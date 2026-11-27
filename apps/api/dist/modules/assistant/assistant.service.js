var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
var AssistantService_1;
import { createPartFromFunctionResponse, FunctionCallingConfigMode, GoogleGenAI, } from '@google/genai';
import { Injectable, Logger, Optional } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { SubscriptionEnforcementService } from '../billing/subscription-enforcement.service.js';
const GEMINI_MODEL = 'gemini-2.5-flash';
const MAX_TOOL_ROUNDS = 4;
const KNOWN_POSITIONS = [
    'CB',
    'LB',
    'RB',
    'CDM',
    'CM',
    'CAM',
    'RW',
    'LW',
    'ST',
];
const NATIONALITY_ALIASES = [
    { match: /\b(algeria|algerian|algérie|algérien)\b|الجزائر/i, value: 'Algeria' },
    { match: /\b(tunisia|tunisian|tunisie|tunisien)\b|تونس/i, value: 'Tunisia' },
    { match: /\b(morocco|moroccan|maroc|marocain)\b|المغرب/i, value: 'Morocco' },
    { match: /\b(mali|malian|malien)\b|مالي/i, value: 'Mali' },
    {
        match: /\b(ivory coast|ivorian|côte d'ivoire|ivoirien)\b|ساحل العاج/i,
        value: 'Ivory Coast',
    },
    { match: /\b(senegal|senegalese|sénégal|sénégalais)\b|السنغال/i, value: 'Senegal' },
];
const TOOL_DECLARATIONS = [
    {
        name: 'search_players',
        description: 'Search global ScoutIQ player database with optional filters for position (CB, LB, RB, CDM, CM, CAM, RW, LW, ST), maximum age, minimum minutes played, and nationality.',
        parametersJsonSchema: {
            type: 'object',
            properties: {
                position: {
                    type: 'string',
                    description: 'Football position code such as CB, LB, RB, CDM, CM, CAM, RW, LW, or ST.',
                },
                maxAge: {
                    type: 'number',
                    description: 'Maximum player age in years.',
                },
                minMinutes: {
                    type: 'number',
                    description: 'Minimum minutes played in a recorded season.',
                },
                nationality: {
                    type: 'string',
                    description: 'Player nationality name in English (e.g. Algeria, Tunisia, Morocco).',
                },
            },
        },
    },
    {
        name: 'get_player_details',
        description: 'Fetch full statistical profile (raw stats, per-90 rates, peer percentiles, data provenance) and workspace-private scouting reports, shortlists, and pipeline status for a specific player by ID or full/partial name.',
        parametersJsonSchema: {
            type: 'object',
            properties: {
                playerNameOrId: {
                    type: 'string',
                    description: 'Exact player ID or full/partial player name.',
                },
            },
            required: ['playerNameOrId'],
        },
    },
    {
        name: 'get_workspace_shortlists',
        description: 'Fetch all recruitment shortlists and their member players belonging exclusively to the active club workspace.',
        parametersJsonSchema: {
            type: 'object',
            properties: {},
        },
    },
    {
        name: 'get_workspace_pipeline',
        description: 'Fetch the recruitment pipeline breakdown by stage and tracked players belonging exclusively to the active club workspace.',
        parametersJsonSchema: {
            type: 'object',
            properties: {},
        },
    },
];
function computeAge(dateOfBirth) {
    if (!dateOfBirth)
        return null;
    const now = new Date();
    let age = now.getUTCFullYear() - dateOfBirth.getUTCFullYear();
    const monthDiff = now.getUTCMonth() - dateOfBirth.getUTCMonth();
    if (monthDiff < 0 ||
        (monthDiff === 0 && now.getUTCDate() < dateOfBirth.getUTCDate())) {
        age -= 1;
    }
    return age;
}
function buildSystemInstruction(locale) {
    const languageDirective = locale === 'fr'
        ? 'Respond exclusively in natural, professional French (fr) football recruitment terminology.'
        : locale === 'ar'
            ? 'Respond exclusively in natural, professional Arabic (ar) football recruitment terminology.'
            : 'Respond exclusively in natural, professional English (en) football recruitment terminology.';
    return [
        'You are ScoutIQ AI Recruitment Analyst, a strictly data-grounded football scouting intelligence assistant.',
        languageDirective,
        'NON-NEGOTIABLE GROUNDING RULES:',
        '1. Always call one or more read-only tools before answering questions about players, statistics, shortlists, scouting reports, or the recruitment pipeline.',
        '2. Cite ONLY facts, numbers, ratings, percentiles, reports, and stage statuses returned verbatim in tool outputs.',
        '3. NEVER fabricate or extrapolate statistics, match history, transfer fees, injuries, or scouting opinions.',
        '4. If a tool returns empty results, missing metrics (null), or low sample minutes (< 900 min), explicitly acknowledge the missing or limited data.',
        '5. Whenever returned player or statistical records have isSynthetic = true, explicitly note that they are SYNTHETIC demo records.',
        '6. Distinguish player visibility scope when relevant: records with scope = "CLUB_PRIVATE" are private to the active club workspace, whereas records with scope = "GLOBAL_CATALOG" come from the shared ScoutIQ global database.',
        '7. Keep proper nouns (player names, club names, competition names) intact without translating them.',
    ].join('\n');
}
let AssistantService = AssistantService_1 = class AssistantService {
    prisma;
    subscriptionEnforcement;
    logger = new Logger(AssistantService_1.name);
    constructor(prisma, subscriptionEnforcement) {
        this.prisma = prisma;
        this.subscriptionEnforcement = subscriptionEnforcement;
    }
    async chat(workspaceId, dto) {
        await this.subscriptionEnforcement?.assertAndRecordAiUsage(workspaceId);
        const locale = dto.locale ?? 'en';
        const message = dto.message.trim();
        const referencedPlayersMap = new Map();
        const apiKey = process.env.GEMINI_API_KEY?.trim();
        if (apiKey) {
            try {
                const reply = await this.runGeminiToolLoop(apiKey, workspaceId, message, locale, referencedPlayersMap);
                if (reply) {
                    return {
                        reply,
                        referencedPlayers: [...referencedPlayersMap.values()],
                        mode: 'gemini-free',
                    };
                }
            }
            catch (err) {
                const errMessage = err instanceof Error ? err.message : 'Unknown Gemini API error';
                this.logger.warn(`Gemini tool-calling failed (${errMessage}); routing to local-fallback.`);
            }
        }
        return this.fallbackRespond(workspaceId, message, locale, referencedPlayersMap);
    }
    async runGeminiToolLoop(apiKey, workspaceId, message, locale, referencedPlayersMap) {
        const ai = new GoogleGenAI({ apiKey });
        const systemInstruction = buildSystemInstruction(locale);
        const contents = [
            {
                role: 'user',
                parts: [{ text: message }],
            },
        ];
        for (let round = 0; round < MAX_TOOL_ROUNDS; round += 1) {
            const response = await ai.models.generateContent({
                model: GEMINI_MODEL,
                contents,
                config: {
                    systemInstruction,
                    temperature: 0.1,
                    tools: [{ functionDeclarations: TOOL_DECLARATIONS }],
                    toolConfig: {
                        functionCallingConfig: {
                            mode: FunctionCallingConfigMode.AUTO,
                        },
                    },
                },
            });
            const functionCalls = response.functionCalls ?? [];
            if (functionCalls.length === 0) {
                const finalText = response.text?.trim();
                return finalText && finalText.length > 0 ? finalText : null;
            }
            const modelContent = response.candidates?.[0]?.content;
            if (modelContent) {
                contents.push(modelContent);
            }
            else {
                contents.push({
                    role: 'model',
                    parts: functionCalls.map((fc) => ({ functionCall: fc })),
                });
            }
            const responseParts = [];
            for (const call of functionCalls) {
                const toolName = call.name ?? '';
                const toolResult = await this.executeTool(workspaceId, toolName, call.args ?? {}, referencedPlayersMap);
                responseParts.push(createPartFromFunctionResponse(call.id ?? toolName, toolName, { result: toolResult }));
            }
            contents.push({
                role: 'user',
                parts: responseParts,
            });
        }
        return null;
    }
    async executeTool(workspaceId, toolName, args, referencedPlayersMap) {
        switch (toolName) {
            case 'search_players':
                return this.toolSearchPlayers(workspaceId, {
                    position: typeof args.position === 'string' ? args.position : undefined,
                    maxAge: typeof args.maxAge === 'number' ? args.maxAge : undefined,
                    minMinutes: typeof args.minMinutes === 'number'
                        ? args.minMinutes
                        : undefined,
                    nationality: typeof args.nationality === 'string'
                        ? args.nationality
                        : undefined,
                }, referencedPlayersMap);
            case 'get_player_details':
                return this.toolGetPlayerDetails(workspaceId, {
                    playerNameOrId: typeof args.playerNameOrId === 'string'
                        ? args.playerNameOrId
                        : '',
                }, referencedPlayersMap);
            case 'get_workspace_shortlists':
                return this.toolGetWorkspaceShortlists(workspaceId, referencedPlayersMap);
            case 'get_workspace_pipeline':
                return this.toolGetWorkspacePipeline(workspaceId, referencedPlayersMap);
            default:
                return { error: `Unknown read-only tool "${toolName}".` };
        }
    }
    registerReferencedPlayer(map, player) {
        const scope = player.workspaceId ? 'CLUB_PRIVATE' : 'GLOBAL_CATALOG';
        const summary = {
            id: player.id,
            scope,
            fullName: player.fullName,
            primaryPosition: player.primaryPosition,
            age: computeAge(player.dateOfBirth),
            clubName: player.currentClub?.name ?? null,
            scoutIqRating: player.seasonStats[0]?.scoutIqRating ?? null,
            isSynthetic: player.isSynthetic,
        };
        map.set(player.id, summary);
        return summary;
    }
    async toolSearchPlayers(workspaceId, args, referencedPlayersMap) {
        const andConditions = [
            { OR: [{ workspaceId: null }, { workspaceId }] },
        ];
        if (args.position) {
            const normalizedPos = args.position.trim().toUpperCase();
            andConditions.push({
                OR: [
                    { primaryPosition: normalizedPos },
                    { secondaryPositions: { has: normalizedPos } },
                ],
            });
        }
        if (args.nationality) {
            andConditions.push({
                nationality: { contains: args.nationality.trim(), mode: 'insensitive' },
            });
        }
        if (args.maxAge !== undefined && args.maxAge > 0) {
            const now = new Date();
            const cutoffDob = new Date(Date.UTC(now.getUTCFullYear() - (args.maxAge + 1), now.getUTCMonth(), now.getUTCDate() + 1));
            andConditions.push({
                dateOfBirth: { gte: cutoffDob },
            });
        }
        if (args.minMinutes !== undefined && args.minMinutes > 0) {
            andConditions.push({
                seasonStats: {
                    some: {
                        minutesPlayed: { gte: args.minMinutes },
                    },
                },
            });
        }
        const players = await this.prisma.player.findMany({
            where: andConditions.length > 0 ? { AND: andConditions } : undefined,
            include: {
                currentClub: {
                    select: {
                        name: true,
                        competition: { select: { name: true } },
                    },
                },
                seasonStats: {
                    orderBy: [{ season: { startYear: 'desc' } }, { updatedAt: 'desc' }],
                    take: 1,
                },
            },
            take: 25,
        });
        const sorted = players
            .sort((a, b) => (b.seasonStats[0]?.scoutIqRating ?? -1) -
            (a.seasonStats[0]?.scoutIqRating ?? -1))
            .slice(0, 10);
        return {
            count: sorted.length,
            players: sorted.map((p) => {
                const ref = this.registerReferencedPlayer(referencedPlayersMap, p);
                const latest = p.seasonStats[0] ?? null;
                return {
                    ...ref,
                    nationality: p.nationality,
                    secondaryPositions: p.secondaryPositions,
                    competitionName: p.currentClub?.competition?.name ?? null,
                    minutesPlayed: latest?.minutesPlayed ?? null,
                    goals: latest?.goals ?? null,
                    assists: latest?.assists ?? null,
                    per90Metrics: latest?.per90Metrics ?? null,
                    percentiles: latest?.percentiles ?? null,
                    sampleSizeSufficient: latest?.sampleSizeSufficient ?? false,
                    dataSource: p.dataSource,
                };
            }),
        };
    }
    async toolGetPlayerDetails(workspaceId, args, referencedPlayersMap) {
        const query = args.playerNameOrId.trim();
        if (!query) {
            return { found: false, player: null };
        }
        const player = await this.prisma.player.findFirst({
            where: {
                AND: [
                    {
                        OR: [
                            { id: query },
                            { fullName: { contains: query, mode: 'insensitive' } },
                        ],
                    },
                    { OR: [{ workspaceId: null }, { workspaceId }] },
                ],
            },
            include: {
                currentClub: {
                    select: {
                        name: true,
                        country: true,
                        competition: { select: { name: true } },
                    },
                },
                seasonStats: {
                    include: {
                        season: { select: { label: true, isCurrent: true } },
                        club: { select: { name: true } },
                        competition: { select: { name: true } },
                    },
                    orderBy: [{ season: { startYear: 'desc' } }, { updatedAt: 'desc' }],
                },
                scoutingReports: {
                    where: { workspaceId },
                    include: {
                        author: { select: { fullName: true } },
                    },
                    orderBy: { createdAt: 'desc' },
                    take: 5,
                },
                shortlistEntries: {
                    where: { workspaceId },
                    include: {
                        shortlist: { select: { id: true, name: true, priority: true } },
                    },
                },
                pipelineEntries: {
                    where: { workspaceId },
                    select: {
                        id: true,
                        stage: true,
                        priority: true,
                        notes: true,
                    },
                },
            },
        });
        if (!player) {
            return { found: false, player: null };
        }
        const ref = this.registerReferencedPlayer(referencedPlayersMap, player);
        const latestStat = player.seasonStats[0] ?? null;
        return {
            found: true,
            player: {
                ...ref,
                nationality: player.nationality,
                secondaryPositions: player.secondaryPositions,
                preferredFoot: player.preferredFoot,
                heightCm: player.heightCm,
                competitionName: player.currentClub?.competition?.name ?? null,
                dataSource: player.dataSource,
                dataConfidence: player.dataConfidence,
                latestSeasonStats: latestStat
                    ? {
                        season: latestStat.season.label,
                        competition: latestStat.competition.name,
                        appearances: latestStat.appearances,
                        starts: latestStat.starts,
                        minutesPlayed: latestStat.minutesPlayed,
                        goals: latestStat.goals,
                        assists: latestStat.assists,
                        per90Metrics: latestStat.per90Metrics,
                        percentiles: latestStat.percentiles,
                        scoutIqRating: latestStat.scoutIqRating,
                        sampleSizeSufficient: latestStat.sampleSizeSufficient,
                    }
                    : null,
                workspaceScoutingReports: player.scoutingReports.map((r) => ({
                    id: r.id,
                    author: r.author.fullName,
                    matchContext: r.matchContext,
                    overallRating: r.overallRating,
                    technicalRating: r.technicalRating,
                    tacticalRating: r.tacticalRating,
                    physicalRating: r.physicalRating,
                    mentalRating: r.mentalRating,
                    strengths: r.strengths,
                    weaknesses: r.weaknesses,
                    overallAssessment: r.summary,
                    recommendation: r.recommendation,
                    createdAt: r.createdAt,
                })),
                workspaceShortlists: player.shortlistEntries.map((s) => ({
                    shortlistId: s.shortlist.id,
                    shortlistName: s.shortlist.name,
                    priority: s.priority,
                    notes: s.notes,
                })),
                workspacePipeline: player.pipelineEntries[0] ?? null,
            },
        };
    }
    async toolGetWorkspaceShortlists(workspaceId, referencedPlayersMap) {
        const shortlists = await this.prisma.shortlist.findMany({
            where: { workspaceId },
            include: {
                players: {
                    where: { workspaceId },
                    include: {
                        player: {
                            include: {
                                currentClub: { select: { name: true } },
                                seasonStats: {
                                    orderBy: [
                                        { season: { startYear: 'desc' } },
                                        { updatedAt: 'desc' },
                                    ],
                                    take: 1,
                                },
                            },
                        },
                    },
                    orderBy: { addedAt: 'desc' },
                },
            },
            orderBy: { updatedAt: 'desc' },
        });
        return {
            totalShortlists: shortlists.length,
            shortlists: shortlists.map((s) => ({
                id: s.id,
                name: s.name,
                description: s.description,
                priority: s.priority,
                playerCount: s.players.length,
                players: s.players.map((entry) => {
                    const ref = this.registerReferencedPlayer(referencedPlayersMap, entry.player);
                    return {
                        ...ref,
                        entryPriority: entry.priority,
                        notes: entry.notes,
                    };
                }),
            })),
        };
    }
    async toolGetWorkspacePipeline(workspaceId, referencedPlayersMap) {
        const entries = await this.prisma.pipelineEntry.findMany({
            where: { workspaceId },
            include: {
                player: {
                    include: {
                        currentClub: { select: { name: true } },
                        seasonStats: {
                            orderBy: [
                                { season: { startYear: 'desc' } },
                                { updatedAt: 'desc' },
                            ],
                            take: 1,
                        },
                    },
                },
                assignedScout: { select: { fullName: true } },
            },
            orderBy: { stageUpdatedAt: 'desc' },
        });
        const stageCounts = {
            IDENTIFIED: 0,
            INITIAL_REVIEW: 0,
            SCOUTING: 0,
            SHORTLISTED: 0,
            CONTACT: 0,
            NEGOTIATION: 0,
            SIGNED: 0,
            REJECTED: 0,
        };
        for (const entry of entries) {
            stageCounts[entry.stage] += 1;
        }
        return {
            totalTracked: entries.length,
            stageCounts,
            entries: entries.map((entry) => {
                const ref = this.registerReferencedPlayer(referencedPlayersMap, entry.player);
                return {
                    ...ref,
                    stage: entry.stage,
                    priority: entry.priority,
                    assignedScout: entry.assignedScout?.fullName ?? null,
                    notes: entry.notes,
                };
            }),
        };
    }
    async fallbackRespond(workspaceId, message, locale, referencedPlayersMap = new Map()) {
        const lower = message.toLowerCase();
        if (/shortlist|shortlists|liste|قائمة|المختصرة/i.test(lower)) {
            const data = await this.toolGetWorkspaceShortlists(workspaceId, referencedPlayersMap);
            return {
                reply: this.formatShortlistsFallback(data, locale),
                referencedPlayers: [...referencedPlayersMap.values()],
                mode: 'local-fallback',
            };
        }
        if (/pipeline|stage|kanban|negotiat|signed|étape|négociation|مسار|مفاوضات|تعاقد/i.test(lower)) {
            const data = await this.toolGetWorkspacePipeline(workspaceId, referencedPlayersMap);
            return {
                reply: this.formatPipelineFallback(data, locale),
                referencedPlayers: [...referencedPlayersMap.values()],
                mode: 'local-fallback',
            };
        }
        const allPlayers = await this.prisma.player.findMany({
            where: { OR: [{ workspaceId: null }, { workspaceId }] },
            select: { id: true, fullName: true },
        });
        const matchedPlayer = allPlayers.find((p) => {
            const fullLower = p.fullName.toLowerCase();
            if (lower.includes(fullLower))
                return true;
            const parts = fullLower.split(/\s+/).filter((part) => part.length >= 4);
            return parts.some((part) => lower.includes(part));
        });
        if (matchedPlayer) {
            const details = await this.toolGetPlayerDetails(workspaceId, { playerNameOrId: matchedPlayer.id }, referencedPlayersMap);
            return {
                reply: this.formatPlayerDetailsFallback(details, locale),
                referencedPlayers: [...referencedPlayersMap.values()],
                mode: 'local-fallback',
            };
        }
        const searchArgs = this.extractSearchArgs(message);
        const searchData = await this.toolSearchPlayers(workspaceId, searchArgs, referencedPlayersMap);
        return {
            reply: this.formatSearchFallback(searchData, searchArgs, locale),
            referencedPlayers: [...referencedPlayersMap.values()],
            mode: 'local-fallback',
        };
    }
    extractSearchArgs(message) {
        const upper = message.toUpperCase();
        const matchedPos = KNOWN_POSITIONS.find((pos) => new RegExp(`\\b${pos}\\b`).test(upper));
        let maxAge;
        const ageMatch = message.match(/\b(?:u|under|max(?:imum)?\s*age|moins\s+de)\s*(\d{2})\b/i) ??
            message.match(/أقل\s+من\s*(\d{2})/);
        if (ageMatch?.[1]) {
            maxAge = Number.parseInt(ageMatch[1], 10);
        }
        let minMinutes;
        const minsMatch = message.match(/(\d{3,4})\s*(?:min|minutes|دقيقة)/i);
        if (minsMatch?.[1]) {
            minMinutes = Number.parseInt(minsMatch[1], 10);
        }
        const nationality = NATIONALITY_ALIASES.find((item) => item.match.test(message))?.value;
        return {
            position: matchedPos,
            maxAge,
            minMinutes,
            nationality,
        };
    }
    formatSearchFallback(data, args, locale) {
        const hasSynthetic = data.players.some((p) => p.isSynthetic);
        const filterParts = [
            args.position ? `pos=${args.position}` : null,
            args.maxAge ? `maxAge=${args.maxAge}` : null,
            args.minMinutes ? `minMinutes=${args.minMinutes}` : null,
            args.nationality ? `nationality=${args.nationality}` : null,
        ].filter(Boolean);
        const criteria = filterParts.length > 0 ? filterParts.join(', ') : 'all';
        if (data.count === 0) {
            if (locale === 'fr') {
                return `Aucun joueur trouvé dans la base ScoutIQ pour les critères (${criteria}). Aucune donnée statistique disponible à afficher.`;
            }
            if (locale === 'ar') {
                return `لم يتم العثور على لاعبين في قاعدة بيانات ScoutIQ وفق المعايير المحددة (${criteria}). لا توجد بيانات إحصائية متاحة للعرض.`;
            }
            return `No players matched your criteria (${criteria}) in the ScoutIQ database. No statistical records are available to cite.`;
        }
        const lines = data.players.map((p, idx) => {
            const ratingText = p.scoutIqRating !== null ? p.scoutIqRating.toFixed(1) : 'N/A';
            const minsText = p.minutesPlayed !== null ? `${p.minutesPlayed} min` : 'N/A';
            const tag = p.isSynthetic ? ' [SYNTHETIC]' : '';
            return `${idx + 1}. ${p.fullName} (${p.primaryPosition}, ${p.clubName ?? '—'}) — ScoutIQ: ${ratingText}, Age: ${p.age ?? 'N/A'}, ${minsText}${tag}`;
        });
        if (locale === 'fr') {
            const header = `Résultats vérifiés ScoutIQ (${data.count} joueurs, filtres : ${criteria}) :`;
            const syntheticNote = hasSynthetic
                ? '\nNote de transparence : Les enregistrements marqués [SYNTHETIC] proviennent du jeu de démonstration synthétique.'
                : '';
            return `${header}\n${lines.join('\n')}${syntheticNote}`;
        }
        if (locale === 'ar') {
            const header = `نتائج ScoutIQ الموثقة (${data.count} لاعبين، المعايير: ${criteria}):`;
            const syntheticNote = hasSynthetic
                ? '\nملاحظة الشفافية: السجلات الموسومة بـ [SYNTHETIC] هي بيانات تجريبية اصطناعية.'
                : '';
            return `${header}\n${lines.join('\n')}${syntheticNote}`;
        }
        const header = `Verified ScoutIQ database results (${data.count} players, filters: ${criteria}):`;
        const syntheticNote = hasSynthetic
            ? '\nData provenance note: Records marked [SYNTHETIC] come from the synthetic demo seed dataset.'
            : '';
        return `${header}\n${lines.join('\n')}${syntheticNote}`;
    }
    formatPlayerDetailsFallback(data, locale) {
        if (!data.found || !data.player) {
            if (locale === 'fr') {
                return 'Joueur introuvable dans la base ScoutIQ.';
            }
            if (locale === 'ar') {
                return 'لم يتم العثور على هذا اللاعب في قاعدة بيانات ScoutIQ.';
            }
            return 'Player not found in the ScoutIQ database.';
        }
        const p = data.player;
        const s = p.latestSeasonStats;
        const ratingText = p.scoutIqRating !== null ? p.scoutIqRating.toFixed(1) : 'N/A';
        const minsText = s?.minutesPlayed !== null && s?.minutesPlayed !== undefined
            ? `${s.minutesPlayed} min`
            : 'N/A';
        const reportsCount = p.workspaceScoutingReports.length;
        const syntheticTag = p.isSynthetic ? ' [SYNTHETIC]' : '';
        const goalsText = s?.goals !== null && s?.goals !== undefined ? String(s.goals) : null;
        const assistsText = s?.assists !== null && s?.assists !== undefined ? String(s.assists) : null;
        if (locale === 'fr') {
            const statsLine = s
                ? `Saison ${s.season} (${s.competition}) : ${minsText}, ${goalsText ?? 'N/D'} buts, ${assistsText ?? 'N/D'} passes déc., Note ScoutIQ ${ratingText}.`
                : 'Aucune statistique saisonnière enregistrée.';
            return `${p.fullName}${syntheticTag} — ${p.primaryPosition} · ${p.clubName ?? 'Sans club'} · Âge : ${p.age ?? 'N/D'}\n${statsLine}\nRapports du club : ${reportsCount} · Source : ${p.dataSource}.`;
        }
        if (locale === 'ar') {
            const statsLine = s
                ? `موسم ${s.season} (${s.competition}): ${minsText}، الأهداف ${goalsText ?? 'غير متاح'}، التمريرات الحاسمة ${assistsText ?? 'غير متاح'}، تقييم ScoutIQ ${ratingText}.`
                : 'لا توجد إحصائيات موسمية مسجلة.';
            return `${p.fullName}${syntheticTag} — ${p.primaryPosition} · ${p.clubName ?? 'بدون نادٍ'} · العمر: ${p.age ?? 'غير متاح'}\n${statsLine}\nتقارير النادي الخاصة: ${reportsCount} · المصدر: ${p.dataSource}.`;
        }
        const statsLine = s
            ? `Season ${s.season} (${s.competition}): ${minsText}, ${goalsText ?? 'N/A'} goals, ${assistsText ?? 'N/A'} assists, ScoutIQ Rating ${ratingText}.`
            : 'No season statistics recorded for this player.';
        return `${p.fullName}${syntheticTag} — ${p.primaryPosition} · ${p.clubName ?? 'Unattached'} · Age: ${p.age ?? 'N/A'}\n${statsLine}\nWorkspace scouting reports: ${reportsCount} · Source: ${p.dataSource}.`;
    }
    formatShortlistsFallback(data, locale) {
        if (data.totalShortlists === 0) {
            if (locale === 'fr') {
                return 'Aucune shortlist n’a encore été créée dans cet espace club.';
            }
            if (locale === 'ar') {
                return 'لا توجد قوائم مختصرة في مساحة عمل هذا النادي بعد.';
            }
            return 'No shortlists have been created in this club workspace yet.';
        }
        const lines = data.shortlists.map((s, idx) => {
            const names = s.players.map((p) => p.fullName).join(', ');
            return `${idx + 1}. ${s.name} [${s.priority}] (${s.playerCount}): ${names || '—'}`;
        });
        if (locale === 'fr') {
            return `Shortlists privées du club (${data.totalShortlists}) :\n${lines.join('\n')}`;
        }
        if (locale === 'ar') {
            return `القوائم المختصرة الخاصة بالنادي (${data.totalShortlists}):\n${lines.join('\n')}`;
        }
        return `Club workspace shortlists (${data.totalShortlists}):\n${lines.join('\n')}`;
    }
    formatPipelineFallback(data, locale) {
        if (data.totalTracked === 0) {
            if (locale === 'fr') {
                return 'Aucun joueur suivi actuellement dans le pipeline de recrutement de ce club.';
            }
            if (locale === 'ar') {
                return 'لا يوجد لاعبون في مسار التعاقدات لهذا النادي حالياً.';
            }
            return 'There are currently no players tracked in this club recruitment pipeline.';
        }
        const activeStages = Object.entries(data.stageCounts)
            .filter(([, count]) => count > 0)
            .map(([stage, count]) => `${stage}: ${count}`)
            .join(' · ');
        const lines = data.entries
            .slice(0, 8)
            .map((e, idx) => `${idx + 1}. ${e.fullName} (${e.primaryPosition}) — ${e.stage} [${e.priority}]`);
        if (locale === 'fr') {
            return `Pipeline du club (${data.totalTracked} joueurs) — ${activeStages}\n${lines.join('\n')}`;
        }
        if (locale === 'ar') {
            return `مسار تعاقدات النادي (${data.totalTracked} لاعب) — ${activeStages}\n${lines.join('\n')}`;
        }
        return `Club recruitment pipeline (${data.totalTracked} players) — ${activeStages}\n${lines.join('\n')}`;
    }
};
AssistantService = AssistantService_1 = __decorate([
    Injectable(),
    __param(1, Optional()),
    __metadata("design:paramtypes", [PrismaService,
        SubscriptionEnforcementService])
], AssistantService);
export { AssistantService };
//# sourceMappingURL=assistant.service.js.map