import { useMemo } from "react";
import { ChatWindow } from "../components/chat/ChatWindow";
import { Sidebar } from "../components/layout/Sidebar";
import { STORAGE_KEYS } from "../constants/storageKeys";
import { useChatState } from "../hooks/useChatState";
import { useLocalStorage } from "../hooks/useLocalStorage";
import { useTheme } from "../hooks/useTheme";

export function ChatPage() {
  const [sidebarCollapsed, setSidebarCollapsed] = useLocalStorage<boolean>(STORAGE_KEYS.sidebarCollapsed, false);
  const { theme, toggleTheme } = useTheme();
  const {
    agents,
    agentsLoading,
    sessions,
    activeAgentId,
    activeSessionId,
    activeSession,
    isStreaming,
    selectAgent,
    selectSession,
    createNewSession,
    sendMessage,
  } = useChatState();

  const selectedAgent = useMemo(() => agents.find((agent) => agent.id === activeAgentId), [activeAgentId, agents]);

  if (agentsLoading) {
    return <div className="app-loading">Loading agents...</div>;
  }

  return (
    <main className="app-shell">
      <Sidebar
        agents={agents}
        activeAgentId={activeAgentId}
        sessions={sessions}
        activeSessionId={activeSessionId}
        collapsed={sidebarCollapsed}
        onSelectAgent={selectAgent}
        onSelectSession={selectSession}
        onCreateSession={createNewSession}
        onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
      />
      <ChatWindow
        agent={selectedAgent}
        session={activeSession}
        isStreaming={isStreaming}
        onSendMessage={sendMessage}
        onToggleSidebar={() => setSidebarCollapsed((prev) => !prev)}
        onToggleTheme={toggleTheme}
        theme={theme}
      />
    </main>
  );
}
