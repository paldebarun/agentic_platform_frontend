import type { AgentOption, ChatSession } from "../../types/chat";
import { Composer } from "./Composer";
import { MessageList } from "./MessageList";

interface ChatWindowProps {
  agent?: AgentOption;
  session: ChatSession | null;
  isStreaming: boolean;
  onSendMessage: (message: string, files: File[]) => Promise<void> | void;
  onToggleSidebar: () => void;
  onToggleTheme: () => void;
  theme: "dark" | "light";
}

export function ChatWindow({
  agent,
  session,
  isStreaming,
  onSendMessage,
  onToggleSidebar,
  onToggleTheme,
  theme,
}: ChatWindowProps) {
  if (!session) {
    return (
      <section className="chat-panel">
        <div className="empty-state">Preparing chat session...</div>
      </section>
    );
  }

  return (
    <section className="chat-panel">
      <header className="chat-header">
        <div>
          <h1 className="chat-title">{agent?.name || "Agent Chat"}</h1>
          <p className="chat-subtitle">{agent?.description || "Conversation scoped to this selected agent."}</p>
        </div>
        <div className="chat-head-actions">
          <button type="button" className="head-icon-btn" onClick={onToggleSidebar}>
            History
          </button>
          <button type="button" className="head-icon-btn" onClick={onToggleTheme}>
            {theme === "dark" ? "Light" : "Dark"}
          </button>
          {isStreaming ? <span className="stream-badge">Streaming</span> : null}
        </div>
      </header>
      <MessageList messages={session.messages} />
      <Composer disabled={isStreaming} onSubmit={onSendMessage} />
    </section>
  );
}
