export declare const ADMIN_PLAYER_SCOPES: readonly ["ALL", "GLOBAL", "PRIVATE"];
export type AdminPlayerScopeFilter = (typeof ADMIN_PLAYER_SCOPES)[number];
export declare class QueryAdminPlayersDto {
    search?: string;
    position?: string;
    league?: string;
    scope: AdminPlayerScopeFilter;
    page: number;
    limit: number;
}
