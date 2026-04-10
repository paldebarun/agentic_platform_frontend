import type { AgentOption } from "../types/chat";

export const FALLBACK_AGENTS: AgentOption[] = [
  {
    id: "contract-compliance-query-interface",
    name: "Document Handling Agent",
    description: "Classification, extraction, validation and image-aware answers.",
  },
];
