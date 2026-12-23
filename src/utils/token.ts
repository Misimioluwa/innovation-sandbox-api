import "dotenv/config";
import jwt from "jsonwebtoken";

const JWT_ISSUER = "innovation-sandbox-api";
const JWT_AUDIENCE = "innovation-sandbox-client";
const JWT_EXPIRES_IN = "1h";

const secret = process.env.JWT_SECRET;

// Require a 256-bit (64 hex character) secret for HS256 signing.
if (!secret || !/^[a-f0-9]{64}$/i.test(secret)) {
    throw new Error("A valid JWT_SECRET is required");
}

const signingKey = Buffer.from(secret, "hex");

/** Signs a short-lived HS256 access token carrying the user ID in `sub`. */
export function generateToken(userId: number): string {
    return jwt.sign({ sub: String(userId) }, signingKey, {
        algorithm: "HS256",
        expiresIn: JWT_EXPIRES_IN,
        issuer: JWT_ISSUER,
        audience: JWT_AUDIENCE
    });
}

/** Verifies an access token and returns the numeric user ID from `sub`. */
export function verifyToken(token: string): number {
    const decoded = jwt.verify(token, signingKey, {
        algorithms: ["HS256"],
        issuer: JWT_ISSUER,
        audience: JWT_AUDIENCE
    });

    if (
        typeof decoded === "string" ||
        typeof decoded.sub !== "string" ||
        typeof decoded.exp !== "number"
    ) {
        throw new Error("Invalid token payload");
    }

    const userId = Number(decoded.sub);
    if (!Number.isSafeInteger(userId) || userId <= 0) {
        throw new Error("Invalid user ID");
    }

    return userId;
}
