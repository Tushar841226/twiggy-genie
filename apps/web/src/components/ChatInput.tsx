
import { useState } from "react";

import type {
  FormEvent,
  KeyboardEvent,
} from "react";

import {
  Send,
  LoaderCircle,
  Sparkles,
} from "lucide-react";

interface ChatInputProps {
  onSend: (message: string) => void;
  loading: boolean;
  disabled?: boolean;
}

export default function ChatInput({
  onSend,
  loading,
  disabled = false,
}: ChatInputProps) {
  const [message, setMessage] = useState("");

  const isDisabled = loading || disabled;

  function sendMessage() {
    const trimmed = message.trim();

    if (
      !trimmed ||
      isDisabled ||
      trimmed.length > 4000
    ) {
      return;
    }

    onSend(trimmed);
    setMessage("");
  }

  function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();
    sendMessage();
  }

  function handleKeyDown(
    event: KeyboardEvent<HTMLTextAreaElement>
  ) {
    if (
      event.key === "Enter" &&
      !event.shiftKey &&
      !event.nativeEvent.isComposing
    ) {
      event.preventDefault();
      sendMessage();
    }
  }

  return (
    <footer className="chat-input-section">
      <form
        className="chat-input-form"
        onSubmit={handleSubmit}
      >
        <div className="chat-input-wrapper">
          <textarea
            value={message}
            onChange={(event) =>
              setMessage(event.target.value)
            }
            onKeyDown={handleKeyDown}
            placeholder="Ask Genie anything... 🍕"
            aria-label="Message Genie"
            rows={2}
            maxLength={4000}
            disabled={isDisabled}
          />

          <button
            className="send-button"
            type="submit"
            disabled={
              isDisabled || !message.trim()
            }
            title="Send message"
            aria-label="Send message"
          >
            {loading ? (
              <LoaderCircle
                size={22}
                className="spinner"
              />
            ) : (
              <Send size={22} />
            )}
          </button>
        </div>

        <div className="input-footer">
          <span>
            <Sparkles size={13} />
            English, Hindi & Hinglish supported
          </span>

          <span>
            {message.length}/4000
          </span>
        </div>
      </form>

      <p className="chat-disclaimer">
        AI recommendations may contain mistakes.
        Review your order before confirming.
      </p>
    </footer>
  );
}
