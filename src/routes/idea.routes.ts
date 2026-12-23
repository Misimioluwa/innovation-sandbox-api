import { Router } from "express";
import {
    getIdeas,
    getIdeaById,
    createIdea,
    updateIdea,
    deleteIdea,
    voteForIdea
} from "../controllers/idea.controller.js";
import {
    authenticate,
    authorizeIdeaManagement
} from "../middleware/auth.middleware.js";

const router = Router();

// Public read endpoints
router.get("/", getIdeas);
router.get("/:id", getIdeaById);

// Authenticated user endpoints
router.post("/", authenticate, createIdea);
router.post("/:id/vote", authenticate, voteForIdea);

// Owner or admin endpoints
router.patch("/:id", authenticate, authorizeIdeaManagement, updateIdea);
router.delete("/:id", authenticate, authorizeIdeaManagement, deleteIdea);

export default router;
