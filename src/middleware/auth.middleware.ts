import type {
    Request,
    Response,
    NextFunction
} from "express";

import { verifyToken } from "../utils/token.js";

import * as userRepository from
    "../repositories/user.repository.js";

export async function authenticate(
    req: Request,
    res: Response,
    next: NextFunction
) {
    const authHeader = req.get("Authorization");

    const token = authHeader?.match(
        /^Bearer\s+(\S+)$/i
    )?.[1];

    if (!token) {
        return res.status(401).json({
            error: "Authentication required"
        });
    }

    let userId: number;

    try {
        userId = verifyToken(token);
    } catch {
        return res.status(401).json({
            error: "Invalid or expired token"
        });
    }

    try {
        const user = await userRepository.findPublicById(userId);

        if (!user) {
            return res.status(401).json({
                error: "Invalid user"
            });
        }

        req.user = user;

        next();

    } catch (error) {
        next(error);
    }
}