import { ChevronUp, Pencil, Tag, Trash2, User } from "lucide-react";
import type { Idea, PublicUser } from "../types/api";
import { StatusBadge } from "./StatusBadge";

interface IdeaCardProps {
    idea: Idea;
    currentUser: PublicUser | null;
    hasVoted: boolean;
    isVoting: boolean;
    onSelect: (idea: Idea) => void;
    onVote: (idea: Idea) => void;
    onEdit: (idea: Idea) => void;
    onDelete: (idea: Idea) => void;
}

export function IdeaCard({
    idea,
    currentUser,
    hasVoted,
    isVoting,
    onSelect,
    onVote,
    onEdit,
    onDelete
}: IdeaCardProps) {
    // Mirrors backend authorizeIdeaManagement: only the owner or an admin can edit/delete.
    const canManage =
        currentUser !== null &&
        (currentUser.role === "admin" || currentUser.id === idea.userId);

    return (
        <article className="group flex flex-col justify-between rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs transition hover:border-indigo-200 hover:shadow-md">
            <div>
                {/* Header row: status + upvote button */}
                <div className="mb-3 flex items-start justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                        <StatusBadge status={idea.status} />
                        <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
                            <Tag className="h-3 w-3 text-slate-400" />
                            {idea.category}
                        </span>
                    </div>

                    <button
                        type="button"
                        disabled={isVoting || hasVoted}
                        onClick={() => onVote(idea)}
                        title={
                            hasVoted
                                ? "You already voted for this idea"
                                : currentUser
                                  ? "Upvote this idea"
                                  : "Sign in to vote"
                        }
                        className={`flex shrink-0 flex-col items-center justify-center rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition cursor-pointer disabled:cursor-default ${
                            hasVoted
                                ? "border-indigo-200 bg-indigo-50 text-indigo-700"
                                : "border-slate-200 bg-slate-50 text-slate-700 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 active:scale-95"
                        }`}
                    >
                        <ChevronUp
                            className={`h-4 w-4 ${isVoting ? "animate-bounce" : ""}`}
                        />
                        <span>{idea.votes}</span>
                    </button>
                </div>

                {/* Clickable body opens the full detail modal */}
                <button
                    type="button"
                    onClick={() => onSelect(idea)}
                    className="w-full text-left cursor-pointer focus:outline-none"
                >
                    <h2 className="text-base font-semibold text-slate-900 transition group-hover:text-indigo-600">
                        {idea.title}
                    </h2>
                    <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-slate-600">
                        {idea.description}
                    </p>
                </button>
            </div>

            {/* Footer: submitter + owner/admin actions */}
            <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                <div className="flex items-center gap-1.5 text-xs text-slate-500">
                    <User className="h-3.5 w-3.5 text-slate-400" />
                    <span className="max-w-[160px] truncate">
                        {idea.submittedBy}
                    </span>
                    {currentUser && currentUser.id === idea.userId && (
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
                            You
                        </span>
                    )}
                </div>

                {canManage && (
                    <div className="flex items-center gap-1">
                        <button
                            type="button"
                            onClick={() => onEdit(idea)}
                            aria-label={`Edit ${idea.title}`}
                            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-indigo-600 cursor-pointer"
                        >
                            <Pencil className="h-4 w-4" />
                        </button>
                        <button
                            type="button"
                            onClick={() => onDelete(idea)}
                            aria-label={`Delete ${idea.title}`}
                            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                        >
                            <Trash2 className="h-4 w-4" />
                        </button>
                    </div>
                )}
            </div>
        </article>
    );
}
