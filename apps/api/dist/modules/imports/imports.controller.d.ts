import { ImportPlayersDto } from './dto/import-players.dto.js';
import { type CsvTemplateResponse, type ImportPlayersSummary, ImportsService } from './imports.service.js';
export declare class ImportsController {
    private readonly importsService;
    constructor(importsService: ImportsService);
    getTemplate(): CsvTemplateResponse;
    importPlayers(workspaceId: string, dto: ImportPlayersDto): Promise<ImportPlayersSummary>;
}
