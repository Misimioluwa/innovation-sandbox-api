import { apiRequest } from "./client";
import type {
    CreateIdeaInput,
    Idea,
    IdeaFilters,
    UpdateIdeaInput
} from "../types/api";

export function fetchIdeas(filters: IdeaFilters = {}): Promise<Idea[]> {
    const params = new URLSearchParams();

    if (filters.search?.trim()) {
        params.set("search", filters.search.trim());
    }
    if (filters.category?.trim()) {
        params.set("category", filters.category.trim());
    }
    if (filters.status) {
        params.set("status", filters.status);
    }
    if (filters.sort === "votes") {
        params.set("sort", "votes");
    }

    const query = params.toString();
    const url = query ? `/api/ideas?${query}` : "/api/ideas";

    return apiRequest<Idea[]>(url);
}

export function fetchIdeaById(id: number): Promise<Idea> {
    return apiRequest<Idea>(`/api/ideas/${id}`);
}

export function createIdea(input: CreateIdeaInput): Promise<Idea> {
    return apiRequest<Idea>("/api/ideas", {
        method: "POST",
        body: input
    });
}

export function updateIdea(id: number, updates: UpdateIdeaInput): Promise<Idea> {
    return apiRequest<Idea>(`/api/ideas/${id}`, {
        method: "PATCH",
        body: updates
    });
}

export function deleteIdea(id: number): Promise<void> {
    return apiRequest<void>(`/api/ideas/${id}`, {
        method: "DELETE"
    });
}

export function voteForIdea(id: number): Promise<Idea> {
    return apiRequest<Idea>(`/api/ideas/${id}/vote`, {
        method: "POST"
    });
}
