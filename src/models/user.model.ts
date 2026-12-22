export type UserRole = "user" | "admin";

export interface PublicUser {
    id: number;
    name: string;
    email: string;
    role: UserRole;
}

export interface User extends PublicUser {
    passwordHash: string;
}

export interface RegisterInput {
    name: string;
    email: string;
    password: string;
}