import * as ideaRepository from "../repositories/idea.repository.js";
import type { Idea, IdeaFilters } from "../models/idea.model.js";

export async function getIdeas(filters: IdeaFilters = {}): Promise<Idea[]> {
    return ideaRepository.findAll(filters);
}

export async function getIdeaById(id: number): Promise<Idea | undefined> {
    return ideaRepository.findById(id);
}

export async function createIdea(
    idea: Omit<Idea, "id" | "votes" | "status">
): Promise<Idea | undefined> {
    return ideaRepository.insert({
        ...idea,
        votes: 0,
        status: "Submitted"
    });
}

export async function updateIdea(
    id: number,
    updates: Partial<Omit<Idea, "id" | "votes" | "submittedBy">>
): Promise<Idea | undefined> {
    return ideaRepository.update(id, updates);
}

export async function deleteIdea(id: number): Promise<boolean> {
    return ideaRepository.deleteById(id);
}

export async function voteForIdea(id: number): Promise<Idea | undefined> {
    return ideaRepository.incrementVotes(id);
}
