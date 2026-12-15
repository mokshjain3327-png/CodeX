import type {
  ChatMessage,
  ChatLanguage,
  ChatResponse,
} from "./types";

const languageNames: Record<ChatLanguage, string> = {
  en: "English",
  hi: "Hindi",
  mr: "Marathi",
};

export async function sendChatMessage(
  message: string,
  history: ChatMessage[],
  language: ChatLanguage
): Promise<ChatResponse> {
  const response = await fetch("/api/chatbot/chat", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    signal: AbortSignal.timeout(45000),
    body: JSON.stringify({
      message: `Reply in ${languageNames[language]}.\n${message}`,
      history: history.slice(-6).map((item) => ({
        role: item.role,
        content: item.content.slice(0, 2000),
      })),
    }),
  });

  if (response.status === 429) {
    throw new Error("AI usage limit reached. Please try again later.");
  }

  if (!response.ok) {
    throw new Error("AI service unavailable. Please try again.");
  }

  const data: ChatResponse = await response.json();

  if (!data.answer) {
    throw new Error("No response received from the AI assistant.");
  }

  return data;
}
