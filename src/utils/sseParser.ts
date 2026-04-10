const POSSIBLE_TEXT_KEYS = [
  "content",
  "text",
  "delta",
  "message",
  "response",
  "output",
  "answer",
] as const;

const extractTextFromObject = (value: unknown): string => {
  if (!value || typeof value !== "object") {
    return "";
  }

  const obj = value as Record<string, unknown>;

  for (const key of POSSIBLE_TEXT_KEYS) {
    const candidate = obj[key];
    if (typeof candidate === "string" && candidate.trim()) {
      return candidate;
    }
  }

  if (Array.isArray(obj.choices)) {
    for (const choice of obj.choices) {
      if (!choice || typeof choice !== "object") {
        continue;
      }
      const parsed = extractTextFromObject(choice);
      if (parsed) {
        return parsed;
      }
    }
  }

  return "";
};

export const normalizeStreamChunk = (rawChunk: string): string => {
  const eventLines = rawChunk
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.startsWith("data:"))
    .map((line) => line.slice("data:".length).trim())
    .filter(Boolean);

  const candidate = (eventLines.length ? eventLines.join("\n") : rawChunk).trim();
  if (!candidate || candidate === "[DONE]") {
    return "";
  }

  try {
    const parsed = JSON.parse(candidate) as unknown;
    if (typeof parsed === "string") {
      return parsed;
    }
    const extracted = extractTextFromObject(parsed);
    return extracted || "";
  } catch {
    return candidate;
  }
};
