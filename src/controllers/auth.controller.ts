import type { Request, Response, NextFunction } from "express";
import * as authService from "../services/auth.service.js";
import { isPlainObject, validPass, validEmail, isValidString, FIELD_LIMITS } from "../utils/validation.js";
import { error } from "node:console";
import { Result } from "pg";

export async function register(
    req: Request,
    res: Response,
    next: NextFunction
) {
    // Validate request body
    if(!isPlainObject(req.body)){
        return res.status(400).json({
            error: "Invalid body"
        });
    }
    // Extract name, email and password
    const {name, email, password} = req.body;
    // Validate all three fields
    if(!isValidString(name,FIELD_LIMITS.name)){
        return res.status(400).json({
            error: "Invalid name"
        });
    }
    if (!validEmail(email,FIELD_LIMITS.email)){
        return res.status(400).json({
            error: "Invalid email"
        });
    }
    if (!validPass(password,FIELD_LIMITS.pass)){
        return res.status(400).json({
            error: "Invalid Password"
        });
    }
    // Call authService.register()
    try{
        const input = {
            name,
            email: email as string,
            password: password as string
        };
        const result = await authService.register(input);
    
    // Handle duplicate email
    if (!result) {
        return res.status(409).json({
            error: "Email already exists"
        });
    }
    // Return the registered public user
    return res.status(201).json(result);
} catch(error){
        next(error);
    }
}

export async function login(
    req: Request,
    res: Response,
    next: NextFunction
) {
    // Validate request body
    if(!isPlainObject(req.body)){
        return res.status(400).json({
            error: "Invalid Body"
        });
    }
    // Extract email and password
    const { email, password} = req.body;
    // Validate both fields
    if(!validEmail(email,FIELD_LIMITS.email)){
        return res.status(400).json({
            error: "Invalid email"
        });
    }
    if(!validPass(password,FIELD_LIMITS.pass)){
        return res.status(400).json({
            error: "Invalid Password"
        });
    }
    // Call authService.login()
try{
    const result = await authService.login(email as string, password as string);

    if (!result) {
        return res.status(401).json({
            error: "Invalid email or password"
        });
    }

    return res.status(200).json(result);
} catch(error) {
    next(error);
}
}