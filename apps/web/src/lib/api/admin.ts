import { apiClient } from "@/lib/api-client";
import type { AdminGlobalCsvImportResult } from "@/types/admin";

const DEFAULT_TEMPLATE_FILENAME = "scoutiq-global-players-template.csv";

function extractDownloadFilename(contentDisposition: string | null): string {
  if (!contentDisposition) return DEFAULT_TEMPLATE_FILENAME;
  const match = contentDisposition.match(/filename="?([^";\n]+)"?/i);
  return match?.[1]?.trim() || DEFAULT_TEMPLATE_FILENAME;
}

/**
 * Downloads the Super Admin Global SaaS Players CSV template from `/admin/players/import/template`.
 */
export async function downloadGlobalPlayersCsvTemplate(): Promise<void> {
  const { blob, contentDisposition } = await apiClient.getBlob(
    "/admin/players/import/template"
  );
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = extractDownloadFilename(contentDisposition);
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

/**
 * Uploads a `.csv` file to `/admin/players/import` to bulk-upsert Global Catalog players (`workspaceId = null`).
 */
export async function importGlobalPlayersCsv(
  file: File
): Promise<AdminGlobalCsvImportResult> {
  const formData = new FormData();
  formData.append("file", file);
  return apiClient.postFormData<AdminGlobalCsvImportResult>(
    "/admin/players/import",
    formData
  );
}
