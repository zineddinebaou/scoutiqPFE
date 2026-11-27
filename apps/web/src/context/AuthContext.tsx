"use client";

import * as React from "react";
import { useLocale } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { apiClient, onApiUnauthorized } from "@/lib/api-client";
import {
  clearAuthStorage,
  getServerAuthSnapshot,
  readAuthStorage,
  subscribeAuthStorage,
  writeAuthStorage,
  type AuthUser,
  type AuthWorkspace,
  type PersistedAuthState,
} from "@/lib/auth-storage";

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterPayload {
  email: string;
  password: string;
  fullName: string;
  clubName: string;
  preferredLocale?: "en" | "fr" | "ar";
  planCode?: "SCOUT" | "AGENT" | "CLUB_STARTER" | "CLUB_PRO";
}

interface AuthApiResponse {
  accessToken: string;
  user: AuthUser;
  workspaces: AuthWorkspace[];
}

interface MeApiResponse {
  user: AuthUser;
  workspaces: AuthWorkspace[];
}

interface AuthContextValue {
  accessToken: string | null;
  user: AuthUser | null;
  workspaces: AuthWorkspace[];
  activeWorkspaceId: string | null;
  activeWorkspace: AuthWorkspace | null;
  isAuthenticated: boolean;
  isHydrated: boolean;
  isLoggingOut: boolean;
  login: (credentials: LoginCredentials) => Promise<void>;
  register: (payload: RegisterPayload) => Promise<void>;
  logout: () => void;
  setActiveWorkspaceId: (workspaceId: string) => void;
  refreshSession: () => Promise<void>;
}

const AuthContext = React.createContext<AuthContextValue | null>(null);

const emptySubscribe = () => () => {};

function resolveActiveWorkspaceId(
  workspaces: AuthWorkspace[],
  preferredId: string | null
): string | null {
  if (preferredId && workspaces.some((w) => w.id === preferredId)) {
    return preferredId;
  }
  return workspaces[0]?.id ?? null;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const locale = useLocale();

  const state = React.useSyncExternalStore(
    subscribeAuthStorage,
    readAuthStorage,
    getServerAuthSnapshot
  );
  const isHydrated = React.useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const hasSyncedSessionRef = React.useRef(false);
  const [isLoggingOut, setIsLoggingOut] = React.useState(false);
  const logoutTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(
    null
  );

  React.useEffect(() => {
    return () => {
      if (logoutTimerRef.current) {
        clearTimeout(logoutTimerRef.current);
      }
    };
  }, []);

  React.useEffect(() => {
    if (!isHydrated || !state?.accessToken || hasSyncedSessionRef.current) {
      return;
    }
    hasSyncedSessionRef.current = true;

    apiClient
      .get<MeApiResponse>("/auth/me", { skipAuthRedirect: false })
      .then((me) => {
        const current = readAuthStorage();
        if (!current?.accessToken) return;
        writeAuthStorage({
          accessToken: current.accessToken,
          user: me.user,
          workspaces: me.workspaces,
          activeWorkspaceId: resolveActiveWorkspaceId(
            me.workspaces,
            current.activeWorkspaceId
          ),
        });
      })
      .catch(() => {
        // 401 handler clears storage and redirects to /[locale]/login
      });
  }, [isHydrated, state?.accessToken]);

  React.useEffect(() => {
    return onApiUnauthorized(() => {
      hasSyncedSessionRef.current = false;
    });
  }, []);

  const login = React.useCallback(
    async (credentials: LoginCredentials) => {
      setIsLoggingOut(false);
      const response = await apiClient.post<AuthApiResponse>(
        "/auth/login",
        credentials,
        { skipAuthRedirect: true }
      );
      hasSyncedSessionRef.current = true;
      writeAuthStorage({
        accessToken: response.accessToken,
        user: response.user,
        workspaces: response.workspaces,
        activeWorkspaceId: resolveActiveWorkspaceId(response.workspaces, null),
      });
      router.replace(response.user.isSuperAdmin === true ? "/admin" : "/");
    },
    [router]
  );

  const register = React.useCallback(
    async (payload: RegisterPayload) => {
      setIsLoggingOut(false);
      const response = await apiClient.post<AuthApiResponse>(
        "/auth/register",
        {
          ...payload,
          preferredLocale:
            payload.preferredLocale ??
            (locale === "fr" || locale === "ar" ? locale : "en"),
        },
        { skipAuthRedirect: true }
      );
      hasSyncedSessionRef.current = true;
      writeAuthStorage({
        accessToken: response.accessToken,
        user: response.user,
        workspaces: response.workspaces,
        activeWorkspaceId: resolveActiveWorkspaceId(response.workspaces, null),
      });
      router.replace("/");
    },
    [locale, router]
  );

  const logout = React.useCallback(() => {
    hasSyncedSessionRef.current = false;
    setIsLoggingOut(true);
    if (logoutTimerRef.current) {
      clearTimeout(logoutTimerRef.current);
    }
    clearAuthStorage();
    router.replace("/");
    logoutTimerRef.current = setTimeout(() => {
      setIsLoggingOut(false);
    }, 500);
  }, [router]);

  const setActiveWorkspaceId = React.useCallback((workspaceId: string) => {
    const current = readAuthStorage();
    if (!current || !current.workspaces.some((w) => w.id === workspaceId)) {
      return;
    }
    const updated: PersistedAuthState = {
      ...current,
      activeWorkspaceId: workspaceId,
    };
    writeAuthStorage(updated);
  }, []);

  const refreshSession = React.useCallback(async () => {
    const current = readAuthStorage();
    if (!current?.accessToken) return;
    const me = await apiClient.get<MeApiResponse>("/auth/me", {
      skipAuthRedirect: false,
    });
    const latest = readAuthStorage();
    if (!latest?.accessToken) return;
    writeAuthStorage({
      accessToken: latest.accessToken,
      user: me.user,
      workspaces: me.workspaces,
      activeWorkspaceId: resolveActiveWorkspaceId(
        me.workspaces,
        latest.activeWorkspaceId
      ),
    });
  }, []);

  const activeWorkspace = React.useMemo(() => {
    if (!state?.workspaces?.length) return null;
    return (
      state.workspaces.find((w) => w.id === state.activeWorkspaceId) ??
      state.workspaces[0] ??
      null
    );
  }, [state]);

  const value = React.useMemo<AuthContextValue>(
    () => ({
      accessToken: state?.accessToken ?? null,
      user: state?.user ?? null,
      workspaces: state?.workspaces ?? [],
      activeWorkspaceId: activeWorkspace?.id ?? null,
      activeWorkspace,
      isAuthenticated: Boolean(state?.accessToken && state?.user),
      isHydrated,
      isLoggingOut,
      login,
      register,
      logout,
      setActiveWorkspaceId,
      refreshSession,
    }),
    [
      state,
      activeWorkspace,
      isHydrated,
      isLoggingOut,
      login,
      register,
      logout,
      setActiveWorkspaceId,
      refreshSession,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = React.useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside an AuthProvider.");
  }
  return ctx;
}
