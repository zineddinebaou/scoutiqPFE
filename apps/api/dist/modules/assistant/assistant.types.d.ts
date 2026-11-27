export type AssistantLocale = 'en' | 'fr' | 'ar';
export type AssistantMode = 'gemini-free' | 'local-fallback';
export type PlayerScopeLabel = 'GLOBAL_CATALOG' | 'CLUB_PRIVATE';
export interface ReferencedPlayerSummary {
    id: string;
    scope?: PlayerScopeLabel;
    fullName: string;
    primaryPosition: string;
    age: number | null;
    clubName: string | null;
    scoutIqRating: number | null;
    isSynthetic: boolean;
}
export interface AssistantChatResponse {
    reply: string;
    referencedPlayers: ReferencedPlayerSummary[];
    mode: AssistantMode;
}
