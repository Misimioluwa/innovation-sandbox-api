import pool from "../config/database.js";
import type { PublicUser, User } from "../models/user.model.js";

/** Inserts a new user and returns undefined if the email is already registered. */
export async function insertUser(
    name: string,
    email: string,
    passwordHash: string
): Promise<PublicUser | undefined> {
    const result = await pool.query<PublicUser>(
        `INSERT INTO users (name, email, password_hash)
         VALUES ($1, $2, $3)
         ON CONFLICT (email) DO NOTHING
         RETURNING id, name, email, role`,
        [name, email, passwordHash]
    );

    return result.rows[0];
}

/** Fetches a full user record (including passwordHash) for credential verification. */
export async function findByEmail(email: string): Promise<User | undefined> {
    const result = await pool.query<User>(
        `SELECT id, name, email, role,
                password_hash AS "passwordHash"
         FROM users
         WHERE email = $1`,
        [email]
    );

    return result.rows[0];
}

/** Fetches non-sensitive user fields safe to attach to requests and return to clients. */
export async function findPublicById(
    id: number
): Promise<PublicUser | undefined> {
    const result = await pool.query<PublicUser>(
        `SELECT id, name, email, role
         FROM users
         WHERE id = $1`,
        [id]
    );

    return result.rows[0];
}
