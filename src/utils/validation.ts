import type { IdeaStatus } from "../models/idea.model.js";

export const FIELD_LIMITS = {
    title: 200,
    submittedBy: 100,
    category: 100,
    name: 100,
    email: 254,
    pass: 128
} as const;

export function isValidStatus(value: unknown): value is IdeaStatus {
    return (
        value === "Submitted" ||
        value === "Under Review" ||
        value === "Approved" ||
        value === "Rejected" ||
        value === "Completed"
    );
}

export function isValidString(
    value: unknown,
    maxLength?: number
): value is string {
    if (typeof value !== "string") {
        return false;
    }

    const trimmed = value.trim();
    if (trimmed.length === 0) {
        return false;
    }

    if (maxLength !== undefined && trimmed.length > maxLength) {
        return false;
    }

    return true;
}

export function parsePositiveId(value: unknown): number | null {
    if (typeof value !== "string" || !/^\d+$/.test(value)) {
        return null;
    }

    const id = Number(value);
    return Number.isSafeInteger(id) && id > 0 ? id : null;
}

export function isPlainObject(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}
export function validEmail(value: unknown, maxLen?: number): boolean {
    if (typeof value !== "string") {
        return false;
    }

    const email = value.trim();
    if (email.length === 0 || (maxLen !== undefined && email.length > maxLen)) {
        return false;
    }

    const re =
  /^(([^<>()[\]\.,;:\s@\"]+(\.[^<>()[\]\.,;:\s@\"]+)*)|(\".+\"))@(([^<>()[\]\.,;:\s@\"]+\.)+[^<>()[\]\.,;:\s@\"]{2,})$/i;
    return re.test(email);
}

export function validPass(value:unknown, maxLen: number): boolean {
    if (typeof value !== "string") {
        return false;
    }

    return value.length <= maxLen && value.length >= 15;
}