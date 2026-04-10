import { ENV } from "../config/env";

const joinUrl = (base: string, path: string): string => {
  const normalizedBase = base.replace(/\/+$/, "");
  const normalizedPath = path.replace(/^\/+/, "");
  return `${normalizedBase}/${normalizedPath}`;
};

export const httpClient = {
  buildUrl(path: string): string {
    return joinUrl(ENV.apiBaseUrl, path);
  },

  async getJson<T>(path: string, signal?: AbortSignal): Promise<T> {
    const response = await fetch(this.buildUrl(path), {
      method: "GET",
      headers: {
        Accept: "application/json",
      },
      signal,
    });

    if (!response.ok) {
      throw new Error(`GET ${path} failed with ${response.status}`);
    }

    return (await response.json()) as T;
  },
};
