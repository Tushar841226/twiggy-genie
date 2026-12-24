
import {
  Bot,
  UserRound,
  Clock,
  Zap,
} from "lucide-react";

import ReactMarkdown from "react-markdown";

import type { Message } from "../types/index";

interface ChatMessageProps {
  message: Message;
}

export default function ChatMessage({
  message,
}: ChatMessageProps) {
  const isUser = message.role === "user";

  const time = new Date(
    message.timestamp
  ).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <article
      className={`chat-message ${
        isUser ? "user-message" : "assistant-message"
      }`}
    >
      <div className="message-avatar">
        {isUser ? (
          <UserRound size={20} />
        ) : (
          <Bot size={22} />
        )}
      </div>

      <div className="message-body">
        <div className="message-header">
          <strong>{isUser ? "You" : "Genie"}</strong>
          <span>{time}</span>
        </div>

        <div className="message-bubble">
          {isUser ? (
            <p>{message.content}</p>
          ) : (
            <div className="markdown-content">
              <ReactMarkdown
                components={{
                  a: ({ children }) => (
                    <span>{children}</span>
                  ),
                  img: () => null,
                }}
              >
                {message.content}
              </ReactMarkdown>
            </div>
          )}
        </div>

        {!isUser && message.metrics && (
          <div className="message-metrics">
            <span>
              <Zap size={12} />
              {message.metrics.toolCalls} tool calls
            </span>

            <span>
              <Clock size={12} />
              {(
                message.metrics.latencyMs / 1000
              ).toFixed(2)}s
            </span>
          </div>
        )}
      </div>
    </article>
  );
}
