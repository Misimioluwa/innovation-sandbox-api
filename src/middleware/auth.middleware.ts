import type { Request, Response, NextFunction } from "express";
import * as ideaService from "../services/idea.service.js";
import * as userRepository from "../repositories/user.repository.js";
import { verifyToken } from "../utils/token.js";
import { parsePositiveId } from "../utils/validation.js";

/** Verifies the Bearer JWT and attaches the public user record to `req.user`. */
export async function authenticate(
    req: Request,
    res: Response,
    next: NextFunction
) {
    const authHeader = req.get("Authorization");
    const token = authHeader?.match(/^Bearer\s+(\S+)$/i)?.[1];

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

/** Ensures the authenticated user is either the idea's owner or an admin. */
export async function authorizeIdeaManagement(
    req: Request,
    res: Response,
    next: NextFunction
) {
    if (!req.user) {
        return res.status(401).json({
            error: "Authentication required"
        });
    }

    const id = parsePositiveId(req.params.id);
    if (id === null) {
        return res.status(400).json({
            error: "Invalid idea ID"
        });
    }

    try {
        const idea = await ideaService.getIdeaById(id);
        if (!idea) {
            return res.status(404).json({
                error: "Idea not found"
            });
        }

        const isOwner = idea.userId === req.user.id;
        const isAdmin = req.user.role === "admin";

        if (!isOwner && !isAdmin) {
            return res.status(403).json({
                error: "Access denied"
            });
        }

        next();
    } catch (error) {
        next(error);
    }
}
