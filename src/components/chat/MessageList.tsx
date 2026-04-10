import { useEffect, useRef } from "react";
import type { ChatMessage } from "../../types/chat";

interface MessageListProps {
  messages: ChatMessage[];
}

const formatTime = (iso: string): string =>
  new Intl.DateTimeFormat("en", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));

export function MessageList({ messages }: MessageListProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) {
      return;
    }
    container.scrollTo({
      top: container.scrollHeight,
      behavior: "smooth",
    });
  }, [messages]);

  return (
    <div ref={containerRef} className="message-list">
      {messages.map((message) => (
        <article key={message.id} className={`message-bubble ${message.role}`}>
          <header className="message-meta">
            <span>{message.role === "user" ? "You" : "Assistant"}</span>
            <span>{formatTime(message.createdAt)}</span>
          </header>
          <p className="message-content">{message.content || (message.status === "streaming" ? "..." : "")}</p>
          {message.attachments?.length ? (
            <div className="message-attachments">
              {message.attachments.map((name, idx) => (
                <span key={`${name}-${idx}`} className="attachment-pill">
                  {name}
                </span>
              ))}
            </div>
          ) : null}
          {message.status === "error" ? <p className="message-error">Response failed.</p> : null}
        </article>
      ))}
    </div>
  );
}
