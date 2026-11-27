import { routing } from "@/i18n/routing";
import { clearAuthStorage, readAuthStorage } from "@/lib/auth-storage";

export class ApiError extends Error {
  status: number;
  details: unknown;

  constructor(status: number, message: string, details?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.details = details;
  }
}

type UnauthorizedListener = () => void;
const unauthorizedListeners = new Set<UnauthorizedListener>();

export function onApiUnauthorized(listener: UnauthorizedListener): () => void {
  unauthorizedListeners.add(listener);
  return () => {
    unauthorizedListeners.delete(listener);
  };
}

function getApiBaseUrl(): string {
  const base =
    process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api/v1";
  return base.replace(/\/+$/, "");
}

function resolveCurrentLocale(): string {
  if (typeof window === "undefined") {
    return routing.defaultLocale;
  }
  const firstSegment = window.location.pathname.split("/").filter(Boolean)[0];
  if (
    firstSegment &&
    (routing.locales as readonly string[]).includes(firstSegment)
  ) {
    return firstSegment;
  }
  return routing.defaultLocale;
}

export interface ApiRequestOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
  skipAuthRedirect?: boolean;
  workspaceId?: string | null;
}

async function executeFetch(
  path: string,
  options: ApiRequestOptions = {}
): Promise<Response> {
  const {
    body,
    headers: customHeaders,
    skipAuthRedirect = false,
    workspaceId: overrideWorkspaceId,
    ...rest
  } = options;

  const auth = readAuthStorage();
  const headers = new Headers(customHeaders);
  const isFormData =
    typeof FormData !== "undefined" && body instanceof FormData;

  if (body !== undefined && !isFormData && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  if (auth?.accessToken && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${auth.accessToken}`);
  }

  const resolvedWorkspaceId =
    overrideWorkspaceId !== undefined
      ? overrideWorkspaceId
      : auth?.activeWorkspaceId;

  if (resolvedWorkspaceId && !headers.has("x-workspace-id")) {
    headers.set("x-workspace-id", resolvedWorkspaceId);
  }

  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const requestBody: BodyInit | undefined =
    body === undefined
      ? undefined
      : isFormData
        ? body
        : JSON.stringify(body);

  const response = await fetch(`${getApiBaseUrl()}${normalizedPath}`, {
    ...rest,
    headers,
    body: requestBody,
  });

  if (response.status === 401 && !skipAuthRedirect) {
    clearAuthStorage();
    unauthorizedListeners.forEach((listener) => listener());
    if (typeof window !== "undefined") {
      const locale = resolveCurrentLocale();
      const loginPath = `/${locale}/login`;
      if (!window.location.pathname.startsWith(loginPath)) {
        window.location.replace(loginPath);
      }
    }
  }

  return response;
}

async function throwResponseError(response: Response): Promise<never> {
  const contentType = response.headers.get("content-type") ?? "";
  const isJson = contentType.includes("application/json");
  const payload = isJson ? await response.json().catch(() => null) : null;

  const rawMessage =
    payload && typeof payload === "object" && "message" in payload
      ? (payload as { message?: string | string[] }).message
      : undefined;
  const message = Array.isArray(rawMessage)
    ? rawMessage.join(", ")
    : rawMessage || response.statusText || "Request failed";
  throw new ApiError(response.status, message, payload);
}

async function request<T>(
  path: string,
  options: ApiRequestOptions = {}
): Promise<T> {
  const response = await executeFetch(path, options);

  if (!response.ok) {
    await throwResponseError(response);
  }

  const contentType = response.headers.get("content-type") ?? "";
  const isJson = contentType.includes("application/json");
  const payload = isJson ? await response.json().catch(() => null) : null;
  return payload as T;
}

async function requestBlob(
  path: string,
  options: ApiRequestOptions = {}
): Promise<{ blob: Blob; contentDisposition: string | null }> {
  const response = await executeFetch(path, { ...options, method: "GET" });

  if (!response.ok) {
    await throwResponseError(response);
  }

  const blob = await response.blob();
  return {
    blob,
    contentDisposition: response.headers.get("content-disposition"),
  };
}

export const apiClient = {
  get: <T>(path: string, options?: ApiRequestOptions) =>
    request<T>(path, { ...options, method: "GET" }),
  getBlob: (path: string, options?: ApiRequestOptions) =>
    requestBlob(path, options),
  post: <T>(path: string, body?: unknown, options?: ApiRequestOptions) =>
    request<T>(path, { ...options, method: "POST", body }),
  postFormData: <T>(
    path: string,
    formData: FormData,
    options?: ApiRequestOptions
  ) => request<T>(path, { ...options, method: "POST", body: formData }),
  patch: <T>(path: string, body?: unknown, options?: ApiRequestOptions) =>
    request<T>(path, { ...options, method: "PATCH", body }),
  delete: <T>(path: string, options?: ApiRequestOptions) =>
    request<T>(path, { ...options, method: "DELETE" }),
};
