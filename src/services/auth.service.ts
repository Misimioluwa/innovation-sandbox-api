import * as argon2 from "argon2";
import * as userRepository from "../repositories/user.repository.js";
import { generateToken } from "../utils/token.js";
import type { PublicUser, RegisterInput } from "../models/user.model.js";

export interface LoginResult {
    accessToken: string;
    user: PublicUser;
}

/** Hashes the password and registers a new user, returning undefined if the email is taken. */
export async function register(
    input: RegisterInput
): Promise<PublicUser | undefined> {
    const passwordHash = await argon2.hash(input.password);

    return userRepository.insertUser(
        input.name.trim(),
        input.email.trim().toLowerCase(),
        passwordHash
    );
}

/** Verifies credentials and issues a signed JWT access token on success. */
export async function login(
    email: string,
    password: string
): Promise<LoginResult | undefined> {
    const user = await userRepository.findByEmail(email.trim().toLowerCase());
    if (!user) {
        return undefined;
    }

    const validPassword = await argon2.verify(user.passwordHash, password);
    if (!validPassword) {
        return undefined;
    }

    const accessToken = generateToken(user.id);

    return {
        accessToken,
        user: {
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role
        }
    };
}
