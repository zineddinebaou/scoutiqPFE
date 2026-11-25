export type AssistantMode = "gemini-free" | "local-fallback";

export interface AssistantReferencedPlayer {
  id: string;
  fullName: string;
  primaryPosition: string;
  age: number | null;
  clubName: string | null;
  scoutIqRating: number | null;
  isSynthetic: boolean;
}

export interface AssistantChatApiResponse {
  reply: string;
  referencedPlayers: AssistantReferencedPlayer[];
  mode: AssistantMode;
}

export interface AssistantMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  referencedPlayers?: AssistantReferencedPlayer[];
  mode?: AssistantMode;
  isError?: boolean;
}
