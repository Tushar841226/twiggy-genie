
import { useEffect, useRef } from "react";

import {
  Bot,
  Sparkles,
  Utensils,
  Wallet,
  Leaf,
  ShoppingCart,
} from "lucide-react";

import ChatMessage from "./ChatMessage";
import type { Message } from "../types/index";

interface ChatWindowProps {
  messages: Message[];
  loading: boolean;
  onSuggestion: (message: string) => void;
}

const SUGGESTIONS = [
  {
    icon: Utensils,
    title: "Discover restaurants",
    prompt: "Find the top 3 restaurants that match my profile.",
  },
  {
    icon: Wallet,
    title: "Budget-friendly food",
    prompt: "Suggest affordable meals within my budget.",
  },
  {
    icon: Leaf,
    title: "Diet-friendly meals",
    prompt: "Recommend dishes that match my dietary preferences and allergies.",
  },
  {
    icon: ShoppingCart,
    title: "View my cart",
    prompt: "Show my current cart.",
  },
];

function ChatWindow({
  messages,
  loading,
  onSuggestion,
}: ChatWindowProps) {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [messages, loading]);

  return (
    <section
      className="chat-window"
      aria-label="Conversation with Genie"
      aria-live="polite"
    >
      {messages.length === 0 && (
        <div className="welcome-screen">
          <div className="welcome-icon">
            <Bot size={48} />
          </div>

          <span className="welcome-label">
            <Sparkles size={15} />
            Your intelligent food companion
          </span>

          <h2>Hey! I'm Genie 👋</h2>

          <p>
            Tell me what you're craving today.
            I'll help you discover restaurants,
            choose meals, manage your cart,
            and place orders within your budget.
          </p>

          <div className="suggestion-grid">
            {SUGGESTIONS.map((suggestion) => {
              const Icon = suggestion.icon;

              return (
                <button
                  key={suggestion.title}
                  className="suggestion-card"
                  onClick={() =>
                    onSuggestion(suggestion.prompt)
                  }
                  disabled={loading}
                >
                  <Icon size={23} />

                  <strong>
                    {suggestion.title}
                  </strong>

                  <span>
                    {suggestion.prompt}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="message-list">
        {messages.map((message) => (
          <ChatMessage
            key={message.id}
            message={message}
          />
        ))}

        {loading && (
          <div className="typing-message">
            <div className="message-avatar">
              <Bot size={22} />
            </div>

            <div className="typing-bubble">
              <div className="typing-dots">
                <span />
                <span />
                <span />
              </div>

              <small>Genie is thinking...</small>
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>
    </section>
  );
}

export default ChatWindow;
