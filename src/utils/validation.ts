import type { IdeaStatus } from "../models/idea.model.js";

export const FIELD_LIMITS = {
    title: 200,
    submittedBy: 100,
    category: 100,
    name: 100,
    email: 254,
    pass: 128
} as const;

const MIN_PASSWORD_LENGTH = 15;

const EMAIL_PATTERN =
    /^(([^<>()[\].,;:\s@"]+(\.[^<>()[\].,;:\s@"]+)*)|(".+"))@(([^<>()[\].,;:\s@"]+\.)+[^<>()[\].,;:\s@"]{2,})$/i;

export function isValidStatus(value: unknown): value is IdeaStatus {
    return (
        value === "Submitted" ||
        value === "Under Review" ||
        value === "Approved" ||
        value === "Rejected" ||
        value === "Completed"
    );
}

/** Validates that a value is a non-empty string within an optional max length. */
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

/** Strictly parses a digits-only string into a positive safe integer, or null. */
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

export function validEmail(value: unknown, maxLen?: number): value is string {
    if (typeof value !== "string") {
        return false;
    }

    const email = value.trim();
    if (email.length === 0 || (maxLen !== undefined && email.length > maxLen)) {
        return false;
    }

    return EMAIL_PATTERN.test(email);
}

/** Validates password length constraints without trimming whitespace. */
export function validPass(value: unknown, maxLen: number): value is string {
    if (typeof value !== "string") {
        return false;
    }

    return value.length >= MIN_PASSWORD_LENGTH && value.length <= maxLen;
}
