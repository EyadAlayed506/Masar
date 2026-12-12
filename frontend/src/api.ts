import type { Application, ApplicationInput } from "./types";

// All URLs are relative: the Vite dev server proxies /auth and /applications
// to the FastAPI backend (see vite.config.ts). The list endpoint needs its
// trailing slash; without it FastAPI answers with a redirect.

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

const TOKEN_KEY = "jobTracker.token";

export const tokenStore = {
  get(): string | null {
    try { return localStorage.getItem(TOKEN_KEY); } catch { return null; }
  },
  set(token: string) {
    try { localStorage.setItem(TOKEN_KEY, token); } catch { /* storage unavailable: token lives for this page only */ }
  },
  clear() {
    try { localStorage.removeItem(TOKEN_KEY); } catch { /* ignore */ }
  },
};

let onUnauthorized: () => void = () => {};
export function setUnauthorizedHandler(fn: () => void) {
  onUnauthorized = fn;
}

async function errorMessage(res: Response): Promise<string> {
  try {
    const body = await res.json();
    if (typeof body.detail === "string") return body.detail;
    if (Array.isArray(body.detail)) {
      return body.detail
        .map((d: { loc?: unknown[]; msg: string }) => {
          const field = d.loc?.[d.loc.length - 1];
          return typeof field === "string" && field !== "body" ? `${field}: ${d.msg}` : d.msg;
        })
        .join(". ");
    }
  } catch { /* not JSON */ }
  return res.statusText || `Error ${res.status}`;
}

async function request<T>(path: string, init: RequestInit = {}, auth = true): Promise<T> {
  const headers = new Headers(init.headers);
  if (auth) {
    const token = tokenStore.get();
    if (token) headers.set("Authorization", `Bearer ${token}`);
  }
  let res: Response;
  try {
    res = await fetch(path, { ...init, headers });
  } catch {
    throw new ApiError(0, "network");
  }
  if (res.status === 401 && auth) {
    tokenStore.clear();
    onUnauthorized();
    throw new ApiError(401, "session");
  }
  if (!res.ok) throw new ApiError(res.status, await errorMessage(res));
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

const json = (method: string, body: unknown): RequestInit => ({
  method,
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});

export const api = {
  /** OAuth2 password form: the email goes in the "username" field. */
  login: (email: string, password: string) =>
    request<{ access_token: string; token_type: string }>(
      "/auth/login",
      { method: "POST", body: new URLSearchParams({ username: email, password }) },
      false,
    ),
  register: (full_name: string, email: string, password: string) =>
    request<{ id: number; full_name: string; email: string }>("/auth/register", json("POST", { full_name, email, password }), false),

  listApplications: () => request<Application[]>("/applications/"),
  createApplication: (input: ApplicationInput) => request<Application>("/applications/", json("POST", input)),
  updateApplication: (id: number, patch: Partial<ApplicationInput>) =>
    request<Application>(`/applications/${id}`, json("PATCH", patch)),
  deleteApplication: (id: number) => request<void>(`/applications/${id}`, { method: "DELETE" }),
};
