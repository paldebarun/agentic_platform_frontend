export const STORAGE_KEYS = {
  sessionMap: "agno.frontend.sessions.v1",
  activeAgent: "agno.frontend.activeAgent.v1",
  activeSessionByAgent: "agno.frontend.activeSessionByAgent.v1",
  theme: "agno.frontend.theme.v1",
  sidebarCollapsed: "agno.frontend.sidebarCollapsed.v1",
} as const;

export const CHAT_LIMITS = {
  maxMessagesPerSession: 120,
  maxMessageChars: 20000,
} as const;
