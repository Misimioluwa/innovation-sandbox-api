import type { Request, Response, NextFunction } from "express";
import * as authService from "../services/auth.service.js";
import {
    FIELD_LIMITS,
    isPlainObject,
    isValidString,
    validEmail,
    validPass
} from "../utils/validation.js";

export async function register(
    req: Request,
    res: Response,
    next: NextFunction
) {
    if (!isPlainObject(req.body)) {
        return res.status(400).json({ error: "Invalid request body" });
    }

    const { name, email, password } = req.body;

    if (!isValidString(name, FIELD_LIMITS.name)) {
        return res.status(400).json({ error: "Invalid name" });
    }

    if (!validEmail(email, FIELD_LIMITS.email)) {
        return res.status(400).json({ error: "Invalid email" });
    }

    if (!validPass(password, FIELD_LIMITS.pass)) {
        return res.status(400).json({ error: "Invalid password" });
    }

    try {
        const result = await authService.register({ name, email, password });

        // `register` returns undefined on email conflict (ON CONFLICT DO NOTHING).
        if (!result) {
            return res.status(409).json({ error: "Email already exists" });
        }

        return res.status(201).json(result);
    } catch (error) {
        next(error);
    }
}

export async function login(
    req: Request,
    res: Response,
    next: NextFunction
) {
    if (!isPlainObject(req.body)) {
        return res.status(400).json({ error: "Invalid request body" });
    }

    const { email, password } = req.body;

    if (!validEmail(email, FIELD_LIMITS.email)) {
        return res.status(400).json({ error: "Invalid email" });
    }

    if (!validPass(password, FIELD_LIMITS.pass)) {
        return res.status(400).json({ error: "Invalid password" });
    }

    try {
        const result = await authService.login(email, password);

        // Return a generic 401 so callers cannot distinguish unknown emails from wrong passwords.
        if (!result) {
            return res.status(401).json({
                error: "Invalid email or password"
            });
        }

        return res.status(200).json(result);
    } catch (error) {
        next(error);
    }
}
