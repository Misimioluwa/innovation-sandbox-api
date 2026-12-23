export interface Idea {
    id: number;
    title: string;
    description: string;
    submittedBy: string;
    category: string;
    votes: number;
    status: IdeaStatus;
    userId: number | null;
}

export type IdeaStatus =
    | "Submitted"
    | "Under Review"
    | "Approved"
    | "Rejected"
    | "Completed";

export interface IdeaFilters {
    search?: string;
    category?: string;
    status?: IdeaStatus;
    sort?: "votes";
}

/** Allowed mutable fields when updating an existing idea. */
export type UpdateIdeaInput = Partial<
    Pick<Idea, "title" | "description" | "category" | "status">
>;

export type VoteResult =
    | { outcome: "voted"; idea: Idea }
    | { outcome: "not_found" }
    | { outcome: "already_voted" };