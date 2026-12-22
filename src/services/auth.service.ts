import * as argon2 from "argon2";
import * as userRepository from "../repositories/user.repository.js";

import type {
    RegisterInput,
    PublicUser
} from "../models/user.model.js";

export async function register(
    input: RegisterInput
): Promise<PublicUser | undefined> {
    const passwordHash = await argon2.hash(
        input.password
    );

    return userRepository.insertUser(
        input.name.trim(),
        input.email.trim().toLowerCase(),
        passwordHash
    );
}

import { generateToken } from "../utils/token.js";

export async function login(
    email: string,
    password: string
): Promise<{
    accessToken: string;
    user: PublicUser;
} | undefined> {

    const user = await userRepository.findByEmail(
        email.trim().toLowerCase()
    );

    if (!user) {
        return undefined;
    }

    const validPassword = await argon2.verify(
        user.passwordHash,
        password
    );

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