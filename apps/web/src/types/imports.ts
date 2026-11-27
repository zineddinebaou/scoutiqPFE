export interface ImportPlayerRecordInput {
  fullName: string;
  age?: number;
  nationality: string;
  primaryPosition: string;
  clubName: string;
  competitionName: string;
  seasonLabel: string;
  appearances: number;
  starts: number;
  minutesPlayed: number;
  goals: number;
  assists: number;
  xg: number;
  xa: number;
  progressivePasses: number;
  progressiveCarries: number;
  tacklesWon: number;
  interceptions: number;
  aerialsWon: number;
  aerialsTotal: number;
  pressures: number;
  contractExpiresAt?: string;
}

export interface ImportPlayersPayload {
  dataSource: string;
  sourceUrl?: string;
  isSynthetic: boolean;
  records: ImportPlayerRecordInput[];
}

export interface ImportPlayersSummaryResponse {
  createdPlayers: number;
  updatedPlayers: number;
  statsUpserted: number;
  warnings: string[];
}

export interface CsvTemplateApiResponse {
  filename: string;
  headers: string[];
  sampleRow: Record<string, string | number>;
  csv: string;
}
