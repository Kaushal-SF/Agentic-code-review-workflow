/** Error thrown for any non-2xx response. `body` holds the parsed JSON error, if any. */
export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public body?: { error?: string; field?: string },
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

/** Small fetch wrapper: JSON in, JSON out, throws ApiError on failure. */
export async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...init?.headers },
  });

  if (!res.ok) {
    const body = await res.json().catch(() => undefined);
    throw new ApiError(res.status, body?.error ?? `Request failed (${res.status})`, body);
  }

  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}
