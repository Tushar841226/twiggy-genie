
import type { Content } from "@google/genai";

interface Conversation {
  history: Content[];
  updatedAt: number;
}

const conversations = new Map<string, Conversation>();

const MAX_HISTORY_MESSAGES = 40;

const SESSION_TTL = 60 * 60 * 1000;

const MAX_SESSIONS = 1000;

export function getConversationHistory(
  userId: string
): Content[] {
  const conversation = conversations.get(userId);

  if (!conversation) {
    return [];
  }

  if (
    Date.now() - conversation.updatedAt >
    SESSION_TTL
  ) {
    conversations.delete(userId);
    return [];
  }

  return structuredClone(conversation.history);
}

export function saveConversationHistory(
  userId: string,
  history: Content[]
): void {
  // Remove expired conversations.
  for (const [id, conversation] of conversations) {
    if (
      Date.now() - conversation.updatedAt >
      SESSION_TTL
    ) {
      conversations.delete(id);
    }
  }

  // Bound memory usage.
  if (
    !conversations.has(userId) &&
    conversations.size >= MAX_SESSIONS
  ) {
    const oldest = [...conversations.entries()]
      .sort((a, b) => a[1].updatedAt - b[1].updatedAt)[0];

    if (oldest) {
      conversations.delete(oldest[0]);
    }
  }

  // Keep complete conversation turns so that
  // function calls and responses remain paired.
  let start = Math.max(
    0,
    history.length - MAX_HISTORY_MESSAGES
  );

  while (start < history.length) {
    const content = history[start];

    const isUserMessage =
      content?.role === "user" &&
      content.parts?.some(
        (part) => typeof part.text === "string"
      ) &&
      !content.parts?.some(
        (part) => part.functionResponse
      );

    if (isUserMessage) {
      break;
    }

    start++;
  }

  conversations.set(userId, {
    history: structuredClone(history.slice(start)),
    updatedAt: Date.now(),
  });
}

export function clearConversationHistory(
  userId: string
): void {
  conversations.delete(userId);
}
