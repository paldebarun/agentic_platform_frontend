import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CHAT_LIMITS, STORAGE_KEYS } from "../constants/storageKeys";
import { useLocalStorage } from "./useLocalStorage";
import type { AgentOption, ChatMessage, ChatSession, SessionMap } from "../types/chat";
import { fetchAgents, streamAgentMessage } from "../services/chatApi";

type ActiveSessionByAgent = Record<string, string>;

const nowIso = (): string => new Date().toISOString();

const createSession = (agentId: string): ChatSession => ({
  id: crypto.randomUUID(),
  agentId,
  title: "New chat",
  createdAt: nowIso(),
  updatedAt: nowIso(),
  messages: [],
});

const trimMessage = (message: ChatMessage): ChatMessage => {
  if (message.content.length <= CHAT_LIMITS.maxMessageChars) {
    return message;
  }
  return {
    ...message,
    content: message.content.slice(-CHAT_LIMITS.maxMessageChars),
  };
};

const capMessages = (messages: ChatMessage[]): ChatMessage[] =>
  messages.slice(-CHAT_LIMITS.maxMessagesPerSession).map(trimMessage);

const inferTitle = (messages: ChatMessage[]): string => {
  const firstUser = messages.find((message) => message.role === "user");
  if (!firstUser?.content) {
    return "New chat";
  }
  const compact = firstUser.content.replace(/\s+/g, " ").trim();
  return compact.length > 48 ? `${compact.slice(0, 48)}...` : compact;
};

export const useChatState = () => {
  const [agents, setAgents] = useState<AgentOption[]>([]);
  const [agentsLoading, setAgentsLoading] = useState(true);
  const [sessionsByAgent, setSessionsByAgent] = useLocalStorage<SessionMap>(STORAGE_KEYS.sessionMap, {});
  const [activeAgentId, setActiveAgentId] = useLocalStorage<string>(STORAGE_KEYS.activeAgent, "");
  const [activeSessionByAgent, setActiveSessionByAgent] = useLocalStorage<ActiveSessionByAgent>(
    STORAGE_KEYS.activeSessionByAgent,
    {},
  );
  const [isStreaming, setIsStreaming] = useState(false);

  const activeStreamController = useRef<AbortController | null>(null);

  useEffect(() => {
    let mounted = true;
    setAgentsLoading(true);
    fetchAgents()
      .then((items) => {
        if (!mounted) {
          return;
        }
        setAgents(items);
      })
      .finally(() => {
        if (mounted) {
          setAgentsLoading(false);
        }
      });
    return () => {
      mounted = false;
    };
  }, []);

  const ensureSessionForAgent = useCallback(
    (agentId: string) => {
      const currentSessions = sessionsByAgent[agentId] || [];
      if (currentSessions.length) {
        if (!activeSessionByAgent[agentId]) {
          setActiveSessionByAgent((prev) => ({
            ...prev,
            [agentId]: currentSessions[0].id,
          }));
        }
        return;
      }

      const fresh = createSession(agentId);
      setSessionsByAgent((prev) => ({
        ...prev,
        [agentId]: [fresh],
      }));
      setActiveSessionByAgent((prev) => ({
        ...prev,
        [agentId]: fresh.id,
      }));
    },
    [activeSessionByAgent, sessionsByAgent, setActiveSessionByAgent, setSessionsByAgent],
  );

  useEffect(() => {
    if (!agents.length) {
      return;
    }

    const selected = agents.some((agent) => agent.id === activeAgentId) ? activeAgentId : agents[0].id;
    if (selected !== activeAgentId) {
      setActiveAgentId(selected);
    }
    ensureSessionForAgent(selected);
  }, [activeAgentId, agents, ensureSessionForAgent, setActiveAgentId]);

  useEffect(() => {
    if (!activeAgentId) {
      return;
    }
    const sessions = sessionsByAgent[activeAgentId] || [];
    const selectedSession = activeSessionByAgent[activeAgentId];
    if (!sessions.length) {
      const fresh = createSession(activeAgentId);
      setSessionsByAgent((prev) => ({ ...prev, [activeAgentId]: [fresh] }));
      setActiveSessionByAgent((prev) => ({ ...prev, [activeAgentId]: fresh.id }));
      return;
    }
    if (!selectedSession || !sessions.some((session) => session.id === selectedSession)) {
      setActiveSessionByAgent((prev) => ({ ...prev, [activeAgentId]: sessions[0].id }));
    }
  }, [activeAgentId, activeSessionByAgent, sessionsByAgent, setActiveSessionByAgent, setSessionsByAgent]);

  useEffect(() => {
    return () => {
      activeStreamController.current?.abort();
    };
  }, []);

  const selectAgent = useCallback(
    (agentId: string) => {
      setActiveAgentId(agentId);
      ensureSessionForAgent(agentId);
    },
    [ensureSessionForAgent, setActiveAgentId],
  );

  const sessions = useMemo(() => sessionsByAgent[activeAgentId] || [], [activeAgentId, sessionsByAgent]);

  const activeSessionId = activeSessionByAgent[activeAgentId] || "";
  const activeSession = useMemo(
    () => sessions.find((session) => session.id === activeSessionId) || sessions[0] || null,
    [activeSessionId, sessions],
  );

  const selectSession = useCallback(
    (sessionId: string) => {
      if (!activeAgentId) {
        return;
      }
      setActiveSessionByAgent((prev) => ({
        ...prev,
        [activeAgentId]: sessionId,
      }));
    },
    [activeAgentId, setActiveSessionByAgent],
  );

  const createNewSession = useCallback(() => {
    if (!activeAgentId) {
      return;
    }
    const session = createSession(activeAgentId);
    setSessionsByAgent((prev) => ({
      ...prev,
      [activeAgentId]: [session, ...(prev[activeAgentId] || [])],
    }));
    setActiveSessionByAgent((prev) => ({
      ...prev,
      [activeAgentId]: session.id,
    }));
  }, [activeAgentId, setActiveSessionByAgent, setSessionsByAgent]);

  const patchActiveSession = useCallback(
    (updater: (session: ChatSession) => ChatSession) => {
      if (!activeAgentId || !activeSession) {
        return;
      }
      setSessionsByAgent((prev) => {
        const updated = (prev[activeAgentId] || []).map((session) =>
          session.id === activeSession.id ? updater(session) : session,
        );
        return {
          ...prev,
          [activeAgentId]: updated,
        };
      });
    },
    [activeAgentId, activeSession, setSessionsByAgent],
  );

  const sendMessage = useCallback(
    async (content: string, files: File[] = []) => {
      if (!activeSession || !activeAgentId || !content.trim() || isStreaming) {
        return;
      }

      activeStreamController.current?.abort();

      const userMessage: ChatMessage = {
        id: crypto.randomUUID(),
        role: "user",
        content: content.trim(),
        createdAt: nowIso(),
        status: "done",
        attachments: files.map((file) => file.name),
      };
      const assistantMessage: ChatMessage = {
        id: crypto.randomUUID(),
        role: "assistant",
        content: "",
        createdAt: nowIso(),
        status: "streaming",
      };

      patchActiveSession((session) => {
        const mergedMessages = capMessages([...session.messages, userMessage, assistantMessage]);
        return {
          ...session,
          title: inferTitle(mergedMessages),
          messages: mergedMessages,
          updatedAt: nowIso(),
        };
      });

      const controller = new AbortController();
      activeStreamController.current = controller;
      setIsStreaming(true);

      try {
        await streamAgentMessage({
          agentId: activeAgentId,
          message: userMessage.content,
          sessionId: activeSession.id,
          files,
          signal: controller.signal,
          onChunk: (token) => {
            patchActiveSession((session) => ({
              ...session,
              updatedAt: nowIso(),
              messages: capMessages(
                session.messages.map((message) =>
                  message.id === assistantMessage.id
                    ? { ...message, content: `${message.content}${token}`, status: "streaming" }
                    : message,
                ),
              ),
            }));
          },
        });

        patchActiveSession((session) => ({
          ...session,
          updatedAt: nowIso(),
          messages: session.messages.map((message) =>
            message.id === assistantMessage.id ? { ...message, status: "done" } : message,
          ),
        }));
      } catch (error) {
        const text = error instanceof Error ? error.message : "Request failed";
        patchActiveSession((session) => ({
          ...session,
          updatedAt: nowIso(),
          messages: session.messages.map((message) =>
            message.id === assistantMessage.id
              ? {
                  ...message,
                  status: "error",
                  content: message.content || `Error: ${text}`,
                }
              : message,
          ),
        }));
      } finally {
        setIsStreaming(false);
      }
    },
    [activeAgentId, activeSession, isStreaming, patchActiveSession],
  );

  return {
    agents,
    agentsLoading,
    sessions,
    activeAgentId,
    activeSessionId: activeSession?.id || "",
    activeSession,
    isStreaming,
    selectAgent,
    selectSession,
    createNewSession,
    sendMessage,
  };
};
