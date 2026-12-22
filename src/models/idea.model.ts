export interface Idea {
    id: number;
    title: string;
    description: string;
    submittedBy: string;
    category: string;
    votes: number;
    status: IdeaStatus;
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