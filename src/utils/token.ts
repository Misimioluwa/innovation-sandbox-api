import "dotenv/config";
import jwt from "jsonwebtoken";

const secret = process.env.JWT_SECRET;

if (!secret || !/^[a-f0-9]{64}$/i.test(secret)) {
    throw new Error("A valid JWT_SECRET is required");
}

const signingKey = Buffer.from(secret, "hex");

export function generateToken(userId: number): string {
    return jwt.sign(
        { sub: String(userId) },
        signingKey,
        {
            algorithm: "HS256",
            expiresIn: "1h",
            issuer: "innovation-sandbox-api",
            audience: "innovation-sandbox-client"
        }
    );
}

export function verifyToken(token: string): number {
    const decoded = jwt.verify(token, signingKey, {
        algorithms: ["HS256"],
        issuer: "innovation-sandbox-api",
        audience: "innovation-sandbox-client"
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