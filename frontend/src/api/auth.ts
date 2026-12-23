import { apiRequest } from "./client";
import type {
    LoginInput,
    LoginResponse,
    PublicUser,
    RegisterInput
} from "../types/api";

export function registerUser(input: RegisterInput): Promise<PublicUser> {
    return apiRequest<PublicUser>("/api/auth/register", {
        method: "POST",
        body: input,
        token: null
    });
}

export function loginUser(input: LoginInput): Promise<LoginResponse> {
    return apiRequest<LoginResponse>("/api/auth/login", {
        method: "POST",
        body: input,
        token: null
    });
}

export function fetchCurrentUser(token: string): Promise<PublicUser> {
    return apiRequest<PublicUser>("/api/auth/me", {
        method: "GET",
        token
    });
}

export function fetchHealth(): Promise<{ status: string }> {
    return apiRequest<{ status: string }>("/health", {
        method: "GET",
        token: null
    });
}
