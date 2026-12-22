import type { Request, Response, NextFunction } from "express";
import type { Idea } from "../models/idea.model.js";
import {
    FIELD_LIMITS,
    isValidStatus,
    isValidString,
    parsePositiveId,
    isPlainObject
} from "../utils/validation.js";
import * as ideaService from "../services/idea.service.js";

const PROTECTED_UPDATE_FIELDS = ["id", "votes", "submittedBy"] as const;

export async function getIdeas(
    req: Request,
    res: Response,
    next: NextFunction
) {
    const { search, category, status, sort } = req.query;

    if (search !== undefined && !isValidString(search)) {
        return res.status(400).json({
            error: "Invalid search parameter"
        });
    }

    if (category !== undefined && !isValidString(category)) {
        return res.status(400).json({
            error: "Invalid category parameter"
        });
    }

    if (status !== undefined && !isValidStatus(status)) {
        return res.status(400).json({
            error: "Invalid status parameter"
        });
    }

    if (sort !== undefined && sort !== "votes") {
        return res.status(400).json({
            error: "Invalid sort parameter"
        });
    }

    try {
        const results = await ideaService.getIdeas({
            search: search?.trim(),
            category: category?.trim(),
            status,
            sort
        });

        res.status(200).json(results);
    } catch (error) {
        next(error);
    }
}

export async function getIdeaById(
    req: Request,
    res: Response,
    next: NextFunction
) {
    const id = parsePositiveId(req.params.id);

    if (id === null) {
        return res.status(400).json({
            error: "Invalid idea ID"
        });
    }

    try {
        const matchingIdea = await ideaService.getIdeaById(id);
        if (!matchingIdea) {
            return res.status(404).json({ error: "Idea not found" });
        }

        res.status(200).json(matchingIdea);
    } catch (error) {
        next(error);
    }
}

export async function createIdea(
    req: Request,
    res: Response,
    next: NextFunction
) {
    if (!isPlainObject(req.body)) {
        return res.status(400).json({ error: "Invalid request body" });
    }

    const { title, description, submittedBy, category } = req.body;

    if (
        !isValidString(title, FIELD_LIMITS.title) ||
        !isValidString(description) ||
        !isValidString(submittedBy, FIELD_LIMITS.submittedBy) ||
        !isValidString(category, FIELD_LIMITS.category)
    ) {
        return res.status(400).json({ error: "Invalid field values" });
    }

    const newIdea: Omit<Idea, "id" | "votes" | "status"> = {
        title: title.trim(),
        description: description.trim(),
        submittedBy: submittedBy.trim(),
        category: category.trim()
    };

    try {
        const createdIdea = await ideaService.createIdea(newIdea);
        res.status(201).json(createdIdea);
    } catch (error) {
        next(error);
    }
}

export async function updateIdea(
    req: Request,
    res: Response,
    next: NextFunction
) {
    const id = parsePositiveId(req.params.id);

    if (id === null) {
        return res.status(400).json({
            error: "Invalid idea ID"
        });
    }

    if (!isPlainObject(req.body)) {
        return res.status(400).json({ error: "Invalid request body" });
    }

    for (const field of PROTECTED_UPDATE_FIELDS) {
        if (field in req.body) {
            return res.status(400).json({
                error: `Cannot update protected field: ${field}`
            });
        }
    }

    const { title, description, category, status } = req.body;

    if (
        title === undefined &&
        description === undefined &&
        category === undefined &&
        status === undefined
    ) {
        return res.status(400).json({
            error: "No valid fields provided for update"
        });
    }

    const editIdea: Partial<Omit<Idea, "id" | "votes" | "submittedBy">> = {};

    if (title !== undefined) {
        if (!isValidString(title, FIELD_LIMITS.title)) {
            return res.status(400).json({ error: "Invalid title" });
        }
        editIdea.title = title.trim();
    }

    if (description !== undefined) {
        if (!isValidString(description)) {
            return res.status(400).json({ error: "Invalid description" });
        }
        editIdea.description = description.trim();
    }

    if (category !== undefined) {
        if (!isValidString(category, FIELD_LIMITS.category)) {
            return res.status(400).json({ error: "Invalid category" });
        }
        editIdea.category = category.trim();
    }

    if (status !== undefined) {
        if (!isValidStatus(status)) {
            return res.status(400).json({ error: "Invalid status" });
        }
        editIdea.status = status;
    }

    try {
        const updatedIdea = await ideaService.updateIdea(id, editIdea);
        if (!updatedIdea) {
            return res.status(404).json({ error: "Idea not found" });
        }

        res.status(200).json(updatedIdea);
    } catch (error) {
        next(error);
    }
}

export async function deleteIdea(
    req: Request,
    res: Response,
    next: NextFunction
) {
    const id = parsePositiveId(req.params.id);

    if (id === null) {
        return res.status(400).json({
            error: "Invalid idea ID"
        });
    }

    try {
        const deleted = await ideaService.deleteIdea(id);
        if (!deleted) {
            return res.status(404).json({ error: "Idea not found" });
        }

        res.status(204).send();
    } catch (error) {
        next(error);
    }
}

export async function voteForIdea(
    req: Request,
    res: Response,
    next: NextFunction
) {
    const id = parsePositiveId(req.params.id);

    if (id === null) {
        return res.status(400).json({
            error: "Invalid idea ID"
        });
    }

    try {
        const updatedIdea = await ideaService.voteForIdea(id);
        if (!updatedIdea) {
            return res.status(404).json({ error: "Idea not found" });
        }

        res.status(200).json(updatedIdea);
    } catch (error) {
        next(error);
    }
}
