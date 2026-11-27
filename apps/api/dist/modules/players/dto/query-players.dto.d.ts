export declare const PLAYER_SORT_FIELDS: readonly ["fullName", "age", "minutesPlayed", "scoutIqRating", "marketValueEur"];
export type PlayerSortField = (typeof PLAYER_SORT_FIELDS)[number];
export declare const PLAYER_SCOPE_FILTERS: readonly ["ALL", "GLOBAL", "PRIVATE"];
export type PlayerScopeFilter = (typeof PLAYER_SCOPE_FILTERS)[number];
export declare class QueryDiscoveryDto {
    scope: PlayerScopeFilter;
}
export declare class QueryPlayersDto {
    search?: string;
    position?: string;
    clubId?: string;
    competitionId?: string;
    nationality?: string;
    minAge?: number;
    maxAge?: number;
    minMinutes?: number;
    scope: PlayerScopeFilter;
    sortBy: PlayerSortField;
    sortOrder: 'asc' | 'desc';
    page: number;
    limit: number;
}
