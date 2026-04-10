export type Role = "user" | "assistant" | "system";

export interface AgentOption {
  id: string;
  name: string;
  description?: string;
}

export interface ChatMessage {
  id: string;
  role: Role;
  content: string;
  createdAt: string;
  status?: "streaming" | "done" | "error";
  attachments?: string[];
}

export interface ChatSession {
  id: string;
  agentId: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  messages: ChatMessage[];
}

export type SessionMap = Record<string, ChatSession[]>;
