"use client";

import * as React from "react";
import { apiClient, ApiError } from "@/lib/api-client";
import type { WorkspaceActivityResponse } from "@/types/workspaces";

interface ActivityStoreState {
  workspaceId: string | null;
  data: WorkspaceActivityResponse | null;
  loading: boolean;
  error: string | null;
}

const INITIAL_STATE: ActivityStoreState = {
  workspaceId: null,
  data: null,
  loading: false,
  error: null,
};

let storeState: ActivityStoreState = INITIAL_STATE;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((listener) => listener());
}

function subscribe(callback: () => void): () => void {
  listeners.add(callback);
  return () => {
    listeners.delete(callback);
  };
}

function getSnapshot(): ActivityStoreState {
  return storeState;
}

function getServerSnapshot(): ActivityStoreState {
  return INITIAL_STATE;
}

export function resetWorkspaceActivityStore(): void {
  storeState = INITIAL_STATE;
  emit();
}

export async function refreshWorkspaceActivity(
  workspaceId: string | null
): Promise<WorkspaceActivityResponse | null> {
  if (!workspaceId) {
    resetWorkspaceActivityStore();
    return null;
  }

  storeState = {
    workspaceId,
    data: storeState.workspaceId === workspaceId ? storeState.data : null,
    loading: true,
    error: null,
  };
  emit();

  try {
    const res = await apiClient.get<WorkspaceActivityResponse>(
      "/workspaces/activity"
    );
    storeState = {
      workspaceId,
      data: res,
      loading: false,
      error: null,
    };
    emit();
    return res;
  } catch (err: unknown) {
    if (err instanceof ApiError && err.status === 401) {
      resetWorkspaceActivityStore();
      return null;
    }
    storeState = {
      workspaceId,
      data: storeState.workspaceId === workspaceId ? storeState.data : null,
      loading: false,
      error: err instanceof Error ? err.message : "Unable to load activity",
    };
    emit();
    return null;
  }
}

export async function markAllWorkspaceActivityRead(): Promise<boolean> {
  try {
    await apiClient.patch("/workspaces/activity/read-all");
    if (storeState.data) {
      storeState = {
        ...storeState,
        data: {
          unreadCount: 0,
          items: storeState.data.items.map((item) => ({
            ...item,
            isRead: true,
          })),
        },
      };
      emit();
    }
    return true;
  } catch (err: unknown) {
    if (err instanceof ApiError && err.status === 401) {
      resetWorkspaceActivityStore();
    }
    return false;
  }
}

export function useWorkspaceActivityStore(): ActivityStoreState {
  return React.useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
