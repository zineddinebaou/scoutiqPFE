import { PrismaService } from '../../prisma/prisma.service.js';
export interface UploadedCsvFile {
    originalname: string;
    mimetype: string;
    size: number;
    buffer: Buffer;
}
export interface GlobalCsvImportRowError {
    row: number;
    fullName?: string;
    message: string;
}
export interface GlobalCsvImportSummary {
    totalRows: number;
    created: number;
    updated: number;
    skipped: number;
    errors: GlobalCsvImportRowError[];
}
export interface GlobalCsvTemplateResult {
    filename: string;
    headers: string[];
    csv: string;
}
export declare class AdminCsvImportService {
    private readonly prisma;
    constructor(prisma: PrismaService);
    getTemplate(): GlobalCsvTemplateResult;
    importGlobalCsv(file: UploadedCsvFile | undefined): Promise<GlobalCsvImportSummary>;
    private resolveOrCreateCompetition;
    private resolveOrCreateClub;
    private resolveSeason;
    private recalculateGlobalCohortPercentiles;
}
