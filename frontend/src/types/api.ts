/** Mirrors the Express API's domain models so frontend and backend stay in sync. */

export type IdeaStatus =
    | "Submitted"
    | "Under Review"
    | "Approved"
    | "Rejected"
    | "Completed";

export const IDEA_STATUSES: readonly IdeaStatus[] = [
    "Submitted",
    "Under Review",
    "Approved",
    "Rejected",
    "Completed"
] as const;

export interface Idea {
    id: number;
    title: string;
    description: string;
    submittedBy: string;
    category: string;
    votes: number;
    status: IdeaStatus;
    userId: number | null;
}

export interface IdeaFilters {
    search?: string;
    category?: string;
    status?: IdeaStatus;
    sort?: "votes";
}

export interface CreateIdeaInput {
    title: string;
    description: string;
    category: string;
}

export type UpdateIdeaInput = Partial<
    Pick<Idea, "title" | "description" | "category" | "status">
>;

export type UserRole = "user" | "admin";

export interface PublicUser {
    id: number;
    name: string;
    email: string;
    role: UserRole;
}

export interface RegisterInput {
    name: string;
    email: string;
    password: string;
}

export interface LoginInput {
    email: string;
    password: string;
}

export interface LoginResponse {
    accessToken: string;
    user: PublicUser;
}

/** Matches backend FIELD_LIMITS in src/utils/validation.ts for instant client feedback. */
export const FIELD_LIMITS = {
    title: 200,
    category: 100,
    name: 100,
    email: 254,
    passwordMin: 15,
    passwordMax: 128
} as const;
