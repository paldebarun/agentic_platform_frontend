import { ENV } from "../config/env";
import { FALLBACK_AGENTS } from "../constants/agents";
import type { AgentOption } from "../types/chat";
import { normalizeStreamChunk } from "../utils/sseParser";
import { httpClient } from "./httpClient";

interface ConfigResponse {
  agents?: AgentConfig[];
}

interface AgentConfig {
  id?: string;
  name?: string;
  description?: string;
  metadata?: {
    description?: string;
  };
}

interface StreamAgentMessageParams {
  agentId: string;
  message: string;
  sessionId: string;
  userId?: string;
  version?: string;
  files?: File[];
  signal?: AbortSignal;
  onChunk: (token: string) => void;
}

const mapAgent = (agent: AgentConfig): AgentOption | null => {
  const id = (agent?.id || "").trim();
  if (!id) {
    return null;
  }

  return {
    id,
    name: (agent?.name || id).trim(),
    description: (agent?.description || agent?.metadata?.description || "").trim() || undefined,
  };
};

export const fetchAgents = async (): Promise<AgentOption[]> => {
  try {
    const config = await httpClient.getJson<ConfigResponse>("/config");
    const agents = (config.agents || []).map(mapAgent).filter((item): item is AgentOption => Boolean(item));
    return agents.length ? agents : FALLBACK_AGENTS;
  } catch {
    return FALLBACK_AGENTS;
  }
};

export const streamAgentMessage = async ({
  agentId,
  message,
  sessionId,
  userId = ENV.defaultUserId,
  version,
  files = [],
  signal,
  onChunk,
}: StreamAgentMessageParams): Promise<void> => {
  const formData = new FormData();
  formData.set("message", message);
  formData.set("stream", "true");
  formData.set("session_id", sessionId);
  formData.set("user_id", userId);
  if (version?.trim()) {
    formData.set("version", version.trim());
  }
  files.forEach((file) => {
    formData.append("files", file);
  });

  const response = await fetch(httpClient.buildUrl(`/agents/${agentId}/send_message`), {
    method: "POST",
    body: formData,
    signal,
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(errorText || `Request failed with ${response.status}`);
  }

  if (!response.body) {
    throw new Error("No stream received from server");
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffered = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) {
      break;
    }

    buffered += decoder.decode(value, { stream: true });

    const events = buffered.split("\n\n");
    buffered = events.pop() || "";

    for (const event of events) {
      const token = normalizeStreamChunk(event);
      if (token) {
        onChunk(token);
      }
    }
  }

  const trailing = normalizeStreamChunk(buffered);
  if (trailing) {
    onChunk(trailing);
  }
};
