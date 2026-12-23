import { Router } from "express";
import { register, login } from "../controllers/auth.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";

const router = Router();

// Public authentication endpoints
router.post("/register", register);
router.post("/login", login);

// Authenticated profile endpoint
router.get("/me", authenticate, (req, res) => {
    res.status(200).json(req.user);
});

export default router;
