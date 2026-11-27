export interface ParsedCsvRow {
    rowNumber: number;
    values: Record<string, string>;
}
export interface ParsedCsvDocument {
    headers: string[];
    rows: ParsedCsvRow[];
}
export declare function parseCsvRecords(rawCsv: string): ParsedCsvDocument;
