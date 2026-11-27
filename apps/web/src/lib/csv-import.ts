import type { ImportPlayerRecordInput } from "@/types/imports";

const VALID_POSITIONS = new Set([
  "CB",
  "LB",
  "RB",
  "CDM",
  "CM",
  "CAM",
  "RW",
  "LW",
  "ST",
]);

function parseCsvLine(line: string): string[] {
  const cells: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      cells.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }

  cells.push(current.trim());
  return cells;
}

function toInt(val: unknown): number {
  const n = Number.parseInt(String(val ?? "0"), 10);
  return Number.isNaN(n) || n < 0 ? 0 : n;
}

function toFloat(val: unknown): number {
  const n = Number.parseFloat(String(val ?? "0"));
  return Number.isNaN(n) || n < 0 ? 0 : n;
}

function normalizeRecord(
  raw: Record<string, unknown>
): ImportPlayerRecordInput | null {
  const fullName = String(raw.fullName ?? "").trim();
  const nationality = String(raw.nationality ?? "").trim();
  const primaryPosition = String(raw.primaryPosition ?? "")
    .trim()
    .toUpperCase();
  const clubName = String(raw.clubName ?? "").trim();
  const competitionName = String(raw.competitionName ?? "").trim();
  const seasonLabel = String(raw.seasonLabel ?? "").trim();

  if (
    !fullName ||
    !nationality ||
    !VALID_POSITIONS.has(primaryPosition) ||
    !clubName ||
    !competitionName ||
    !seasonLabel
  ) {
    return null;
  }

  const parsedAge =
    raw.age !== undefined && raw.age !== ""
      ? Number.parseInt(String(raw.age), 10)
      : undefined;
  const contractExpiresAt =
    typeof raw.contractExpiresAt === "string" && raw.contractExpiresAt.trim() !== ""
      ? raw.contractExpiresAt.trim()
      : undefined;

  return {
    fullName,
    ...(parsedAge !== undefined && !Number.isNaN(parsedAge)
      ? { age: parsedAge }
      : {}),
    ...(contractExpiresAt ? { contractExpiresAt } : {}),
    nationality,
    primaryPosition,
    clubName,
    competitionName,
    seasonLabel,
    appearances: toInt(raw.appearances),
    starts: toInt(raw.starts),
    minutesPlayed: toInt(raw.minutesPlayed),
    goals: toInt(raw.goals),
    assists: toInt(raw.assists),
    xg: toFloat(raw.xg),
    xa: toFloat(raw.xa),
    progressivePasses: toInt(raw.progressivePasses),
    progressiveCarries: toInt(raw.progressiveCarries),
    tacklesWon: toInt(raw.tacklesWon),
    interceptions: toInt(raw.interceptions),
    aerialsWon: toInt(raw.aerialsWon),
    aerialsTotal: toInt(raw.aerialsTotal),
    pressures: toInt(raw.pressures),
  };
}

export function parseCsvOrJsonRecords(
  content: string,
  fileName: string
): ImportPlayerRecordInput[] {
  const trimmed = content.trim();
  if (!trimmed) return [];

  if (fileName.toLowerCase().endsWith(".json") || trimmed.startsWith("[") || trimmed.startsWith("{")) {
    const parsed: unknown = JSON.parse(trimmed);
    const rows = Array.isArray(parsed)
      ? parsed
      : parsed &&
          typeof parsed === "object" &&
          Array.isArray((parsed as { records?: unknown }).records)
        ? (parsed as { records: unknown[] }).records
        : [];

    return rows
      .filter((r): r is Record<string, unknown> => Boolean(r) && typeof r === "object")
      .map(normalizeRecord)
      .filter((r): r is ImportPlayerRecordInput => r !== null);
  }

  const lines = trimmed
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (lines.length < 2) return [];

  const headers = parseCsvLine(lines[0]);
  const records: ImportPlayerRecordInput[] = [];

  for (let i = 1; i < lines.length; i += 1) {
    const cells = parseCsvLine(lines[i]);
    const rowObj: Record<string, unknown> = {};
    for (let j = 0; j < headers.length; j += 1) {
      rowObj[headers[j]] = cells[j] ?? "";
    }
    const normalized = normalizeRecord(rowObj);
    if (normalized) {
      records.push(normalized);
    }
  }

  return records;
}
