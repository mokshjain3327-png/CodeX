export type ChatRole = "user" | "assistant";

export type ChatLanguage = "en" | "hi" | "mr";

export interface ChatMessage {
  role: ChatRole;
  content: string;
}

export interface ChatResponse {
  answer: string;
  model: string;
  success: boolean;
}
