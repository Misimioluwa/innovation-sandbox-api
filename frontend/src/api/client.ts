/** Typed error carrying the HTTP status code returned by the API. */
export class ApiClientError extends Error {
    readonly status: number;

    constructor(message: string, status: number) {
        super(message);
        this.name = "ApiClientError";
        this.status = status;
    }
}

const TOKEN_STORAGE_KEY = "innovation_sandbox_token";

export function getStoredToken(): string | null {
    return localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setStoredToken(token: string | null): void {
    if (token) {
        localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
        localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
}

interface RequestOptions {
    method?: "GET" | "POST" | "PATCH" | "DELETE";
    body?: unknown;
    token?: string | null;
}

/**
 * Thin fetch wrapper that handles JSON serialization, Bearer auth headers,
 * 204 empty responses, and structured API error messages in one place.
 */
export async function apiRequest<T>(
    path: string,
    options: RequestOptions = {}
): Promise<T> {
    const { method = "GET", body, token = getStoredToken() } = options;

    const headers: Record<string, string> = {};
    if (body !== undefined) {
        headers["Content-Type"] = "application/json";
    }
    if (token) {
        headers["Authorization"] = `Bearer ${token}`;
    }

    const response = await fetch(path, {
        method,
        headers,
        body: body !== undefined ? JSON.stringify(body) : undefined
    });

    if (response.status === 204) {
        return undefined as T;
    }

    const data: unknown = await response.json().catch(() => null);

    if (!response.ok) {
        const message =
            data &&
            typeof data === "object" &&
            "error" in data &&
            typeof data.error === "string"
                ? data.error
                : `Request failed with status ${response.status}`;

        throw new ApiClientError(message, response.status);
    }

    return data as T;
}
