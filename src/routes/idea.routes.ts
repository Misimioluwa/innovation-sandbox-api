import { Router } from "express";
import { getIdeas, getIdeaById, createIdea, updateIdea, deleteIdea, voteForIdea } from "../controllers/idea.controller.js";


const router = Router();

router.get("/", getIdeas);
router.get("/:id", getIdeaById);
router.post("/", createIdea);
router.patch("/:id", updateIdea);
router.delete("/:id", deleteIdea);
router.post("/:id/vote", voteForIdea);

export default router;