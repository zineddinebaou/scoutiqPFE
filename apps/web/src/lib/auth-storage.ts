export type WorkspaceRole =
  | "CLUB_ADMIN"
  | "SPORTING_DIRECTOR"
  | "HEAD_SCOUT"
  | "SCOUT"
  | "ANALYST"
  | "VIEWER";

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  preferredLocale: string;
  isActive: boolean;
  isSuperAdmin?: boolean;
}

export interface AuthWorkspace {
  id: string;
  name: string;
  slug: string;
  country: string | null;
  league?: string | null;
  isSynthetic: boolean;
  role: WorkspaceRole;
}

export interface PersistedAuthState {
  accessToken: string;
  user: AuthUser;
  workspaces: AuthWorkspace[];
  activeWorkspaceId: string | null;
}

const AUTH_STORAGE_KEY = "scoutiq.auth.v1";
const listeners = new Set<() => void>();

let cachedRaw: string | null | undefined;
let cachedParsed: PersistedAuthState | null = null;

function notifyListeners() {
  listeners.forEach((listener) => listener());
}

export function subscribeAuthStorage(callback: () => void): () => void {
  listeners.add(callback);
  if (typeof window === "undefined") {
    return () => {
      listeners.delete(callback);
    };
  }
  const handleStorage = (event: StorageEvent) => {
    if (event.key === AUTH_STORAGE_KEY) {
      cachedRaw = undefined;
      callback();
    }
  };
  window.addEventListener("storage", handleStorage);
  return () => {
    listeners.delete(callback);
    window.removeEventListener("storage", handleStorage);
  };
}

export function getServerAuthSnapshot(): PersistedAuthState | null {
  return null;
}

export function readAuthStorage(): PersistedAuthState | null {
  if (typeof window === "undefined") {
    return null;
  }
  try {
    const raw = window.localStorage.getItem(AUTH_STORAGE_KEY);
    if (raw === cachedRaw) {
      return cachedParsed;
    }
    cachedRaw = raw;
    if (!raw) {
      cachedParsed = null;
      return null;
    }
    const parsed = JSON.parse(raw) as PersistedAuthState;
    cachedParsed =
      parsed?.accessToken && parsed?.user?.id ? parsed : null;
    return cachedParsed;
  } catch {
    cachedRaw = undefined;
    cachedParsed = null;
    return null;
  }
}

export function writeAuthStorage(state: PersistedAuthState): void {
  if (typeof window === "undefined") {
    return;
  }
  const serialized = JSON.stringify(state);
  cachedRaw = serialized;
  cachedParsed = state;
  window.localStorage.setItem(AUTH_STORAGE_KEY, serialized);
  notifyListeners();
}

export function clearAuthStorage(): void {
  if (typeof window === "undefined") {
    return;
  }
  cachedRaw = null;
  cachedParsed = null;
  window.localStorage.removeItem(AUTH_STORAGE_KEY);
  for (const cookieName of [
    AUTH_STORAGE_KEY,
    "scoutiq_token",
    "accessToken",
  ]) {
    document.cookie = `${cookieName}=; Max-Age=0; path=/; SameSite=Lax`;
  }
  notifyListeners();
}
