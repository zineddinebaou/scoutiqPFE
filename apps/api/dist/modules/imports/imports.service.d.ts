import { PrismaService } from '../../prisma/prisma.service.js';
import { SubscriptionEnforcementService } from '../billing/subscription-enforcement.service.js';
import type { ImportPlayerRecordDto, ImportPlayersDto } from './dto/import-players.dto.js';
export type PeerGroup = 'CB' | 'FB' | 'DM_CM' | 'AM_W' | 'ST';
export interface Per90MetricsRecord {
    goalsPer90: number;
    assistsPer90: number;
    xgPer90: number;
    xaPer90: number;
    progressivePassesPer90: number;
    progressiveCarriesPer90: number;
    pressuresPer90: number;
    interceptionsPer90: number;
    tacklesWonPer90: number;
    aerialWinPct: number;
}
export interface ImportPlayersSummary {
    createdPlayers: number;
    updatedPlayers: number;
    statsUpserted: number;
    warnings: string[];
}
export interface CsvTemplateResponse {
    filename: string;
    headers: string[];
    sampleRow: Record<string, string | number>;
    csv: string;
}
export declare function toPeerGroup(position: string): PeerGroup;
export declare function computePer90Metrics(record: Pick<ImportPlayerRecordDto, 'minutesPlayed' | 'goals' | 'assists' | 'xg' | 'xa' | 'progressivePasses' | 'progressiveCarries' | 'pressures' | 'interceptions' | 'tacklesWon' | 'aerialsWon' | 'aerialsTotal'>): Per90MetricsRecord;
export declare function computeDataConfidence(minutesPlayed: number): number;
export declare function percentileRank(value: number, peerValues: number[]): number;
export declare function computeScoutIqRating(group: PeerGroup, percentiles: Record<keyof Per90MetricsRecord, number>, sampleSizeSufficient: boolean): number;
export declare class ImportsService {
    private readonly prisma;
    private readonly subscriptionEnforcement?;
    constructor(prisma: PrismaService, subscriptionEnforcement?: SubscriptionEnforcementService | undefined);
    getCsvTemplate(): CsvTemplateResponse;
    importPlayers(workspaceId: string, dto: ImportPlayersDto): Promise<ImportPlayersSummary>;
    private recalculateCohortPercentiles;
}
