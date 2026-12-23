import express, {
    type NextFunction,
    type Request,
    type Response
} from "express";
import authRouter from "./routes/auth.routes.js";
import ideaRouter from "./routes/idea.routes.js";

const app = express();

app.use(express.json());

app.get("/health", (_req, res) => {
    res.status(200).json({ status: "healthy" });
});

app.use("/api/auth", authRouter);
app.use("/api/ideas", ideaRouter);

// Central error handler: map malformed JSON to 400 and everything else to 500.
app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof SyntaxError && "status" in err && err.status === 400) {
        return res.status(400).json({ error: "Invalid JSON payload" });
    }

    console.error(err);
    res.status(500).json({ error: "Internal server error" });
});

export default app;

