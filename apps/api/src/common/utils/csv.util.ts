export interface ParsedCsvRow {
  rowNumber: number;
  values: Record<string, string>;
}

export interface ParsedCsvDocument {
  headers: string[];
  rows: ParsedCsvRow[];
}

/**
 * Parses an optional `YYYY-MM-DD` (or ISO-8601) date string into a UTC Date.
 * Returns `null` when empty, `undefined` when invalid.
 */
export function parseOptionalCsvDate(raw: string | undefined): Date | null | undefined {
  const trimmed = raw?.trim() ?? '';
  if (!trimmed) return null;

  const ymdMatch = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (ymdMatch) {
    const year = Number.parseInt(ymdMatch[1], 10);
    const month = Number.parseInt(ymdMatch[2], 10);
    const day = Number.parseInt(ymdMatch[3], 10);
    const date = new Date(Date.UTC(year, month - 1, day));
    if (
      date.getUTCFullYear() !== year ||
      date.getUTCMonth() !== month - 1 ||
      date.getUTCDate() !== day
    ) {
      return undefined;
    }
    return date;
  }

  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) {
    return undefined;
  }
  return parsed;
}

/**
 * Splits a raw CSV string into RFC-4180 logical records while respecting
 * quoted commas, escaped double quotes (`""`), and newlines inside quotes.
 */
function parseCsvMatrix(rawCsv: string): string[][] {
  const text = rawCsv.replace(/^\uFEFF/, '');
  const matrix: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];

    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          cell += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        cell += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(cell.trim());
      cell = '';
    } else if (ch === '\r') {
      if (text[i + 1] === '\n') {
        i += 1;
      }
      row.push(cell.trim());
      matrix.push(row);
      row = [];
      cell = '';
    } else if (ch === '\n') {
      row.push(cell.trim());
      matrix.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }

  if (cell.length > 0 || row.length > 0) {
    row.push(cell.trim());
    matrix.push(row);
  }

  return matrix;
}

/**
 * Parses a CSV payload into trimmed header names and 1-indexed spreadsheet rows,
 * skipping completely blank lines while preserving original line numbers.
 */
export function parseCsvRecords(rawCsv: string): ParsedCsvDocument {
  const matrix = parseCsvMatrix(rawCsv);
  if (matrix.length === 0) {
    return { headers: [], rows: [] };
  }

  let headerIdx = -1;
  for (let i = 0; i < matrix.length; i += 1) {
    if (matrix[i].some((val) => val.length > 0)) {
      headerIdx = i;
      break;
    }
  }

  if (headerIdx === -1) {
    return { headers: [], rows: [] };
  }

  const headers = matrix[headerIdx].map((h) => h.trim());
  const rows: ParsedCsvRow[] = [];

  for (let i = headerIdx + 1; i < matrix.length; i += 1) {
    const cells = matrix[i];
    if (!cells.some((val) => val.length > 0)) {
      continue;
    }

    const values: Record<string, string> = {};
    for (let col = 0; col < headers.length; col += 1) {
      const header = headers[col];
      if (header) {
        values[header] = (cells[col] ?? '').trim();
      }
    }

    rows.push({
      rowNumber: i + 1,
      values,
    });
  }

  return { headers, rows };
}
