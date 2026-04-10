const DEFAULT_API_BASE_URL = "http://localhost:8000";

export const ENV = {
  apiBaseUrl: (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim() || DEFAULT_API_BASE_URL,
  defaultUserId: (import.meta.env.VITE_DEFAULT_USER_ID as string | undefined)?.trim() || "",
} as const;
