import type { AgentOption, ChatSession } from "../../types/chat";

interface SidebarProps {
  agents: AgentOption[];
  activeAgentId: string;
  sessions: ChatSession[];
  activeSessionId: string;
  collapsed: boolean;
  onSelectAgent: (agentId: string) => void;
  onSelectSession: (sessionId: string) => void;
  onCreateSession: () => void;
  onToggleCollapse: () => void;
}

const formatTime = (iso: string): string =>
  new Intl.DateTimeFormat("en", {
    hour: "2-digit",
    minute: "2-digit",
    month: "short",
    day: "numeric",
  }).format(new Date(iso));

export function Sidebar({
  agents,
  activeAgentId,
  sessions,
  activeSessionId,
  collapsed,
  onSelectAgent,
  onSelectSession,
  onCreateSession,
  onToggleCollapse,
}: SidebarProps) {
  return (
    <aside className={`sidebar ${collapsed ? "collapsed" : ""}`}>
      <div className="sidebar-section">
        <div className="history-head">
          <h2 className="sidebar-title">Agents</h2>
          <button type="button" className="new-chat-button" onClick={onToggleCollapse}>
            {collapsed ? "Open" : "Close"}
          </button>
        </div>
        <div className="agent-list">
          {agents.map((agent) => (
            <button
              key={agent.id}
              type="button"
              onClick={() => onSelectAgent(agent.id)}
              className={`agent-button ${agent.id === activeAgentId ? "active" : ""}`}
            >
              <span className="agent-name">{agent.name}</span>
              {agent.description ? <span className="agent-description">{agent.description}</span> : null}
            </button>
          ))}
        </div>
      </div>

      <div className="sidebar-section sidebar-section-grow">
        <div className="history-head">
          <h2 className="sidebar-title">Chat history</h2>
          <button type="button" className="new-chat-button" onClick={onCreateSession}>
            + New
          </button>
        </div>
        <div className="history-list">
          {sessions.map((session) => (
            <button
              key={session.id}
              type="button"
              onClick={() => onSelectSession(session.id)}
              className={`history-item ${session.id === activeSessionId ? "active" : ""}`}
            >
              <span className="history-title">{session.title}</span>
              <span className="history-time">{formatTime(session.updatedAt)}</span>
            </button>
          ))}
        </div>
      </div>
    </aside>
  );
}
