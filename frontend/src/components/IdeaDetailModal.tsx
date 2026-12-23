import { useEffect, useState } from "react";
import {
    ChevronUp,
    Pencil,
    ShieldCheck,
    Tag,
    Trash2,
    User,
    X
} from "lucide-react";
import {
    IDEA_STATUSES,
    type Idea,
    type IdeaStatus,
    type PublicUser
} from "../types/api";
import { StatusBadge } from "./StatusBadge";

interface IdeaDetailModalProps {
    idea: Idea | null;
    currentUser: PublicUser | null;
    hasVoted: boolean;
    isVoting: boolean;
    onClose: () => void;
    onVote: (idea: Idea) => void;
    onEdit: (idea: Idea) => void;
    onDelete: (idea: Idea) => Promise<void>;
    onStatusChange: (idea: Idea, status: IdeaStatus) => Promise<void>;
}

export function IdeaDetailModal({
    idea,
    currentUser,
    hasVoted,
    isVoting,
    onClose,
    onVote,
    onEdit,
    onDelete,
    onStatusChange
}: IdeaDetailModalProps) {
    const [confirmingDelete, setConfirmingDelete] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);
    const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);

    useEffect(() => {
        setConfirmingDelete(false);
        setIsDeleting(false);
    }, [idea?.id]);

    useEffect(() => {
        if (!idea) return;
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") onClose();
        };
        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [idea, onClose]);

    if (!idea) {
        return null;
    }

    const isAdmin = currentUser?.role === "admin";
    const canManage =
        currentUser !== null &&
        (isAdmin || currentUser.id === idea.userId);

    async function handleDelete() {
        if (!idea) return;
        setIsDeleting(true);
        try {
            await onDelete(idea);
            onClose();
        } finally {
            setIsDeleting(false);
        }
    }

    async function handleQuickStatusChange(nextStatus: IdeaStatus) {
        if (!idea || nextStatus === idea.status) return;
        setIsUpdatingStatus(true);
        try {
            await onStatusChange(idea, nextStatus);
        } finally {
            setIsUpdatingStatus(false);
        }
    }

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="idea-detail-title"
            className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
            onClick={(e) => {
                if (e.target === e.currentTarget) onClose();
            }}
        >
            <div className="w-full max-w-2xl overflow-hidden rounded-2xl bg-white shadow-2xl">
                {/* Top bar */}
                <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-6 py-4">
                    <div className="flex flex-wrap items-center gap-2">
                        <StatusBadge status={idea.status} />
                        <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
                            <Tag className="h-3 w-3 text-slate-400" />
                            {idea.category}
                        </span>
                        <span className="text-xs text-slate-400">
                            #{idea.id}
                        </span>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close modal"
                        className="rounded-lg p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
                    >
                        <X className="h-5 w-5" />
                    </button>
                </div>

                {/* Main body */}
                <div className="max-h-[70vh] overflow-y-auto px-6 py-5">
                    <h2
                        id="idea-detail-title"
                        className="text-xl font-bold text-slate-900"
                    >
                        {idea.title}
                    </h2>

                    <div className="mt-2 flex items-center gap-2 text-xs text-slate-500">
                        <User className="h-3.5 w-3.5 text-slate-400" />
                        <span>Submitted by {idea.submittedBy}</span>
                    </div>

                    <p className="mt-5 whitespace-pre-wrap text-sm leading-relaxed text-slate-700">
                        {idea.description}
                    </p>

                    {/* Admin-only quick status workflow */}
                    {isAdmin && (
                        <div className="mt-6 rounded-xl border border-indigo-100 bg-indigo-50/60 p-4">
                            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                                <div className="flex items-center gap-2 text-xs font-semibold text-indigo-900">
                                    <ShieldCheck className="h-4 w-4 text-indigo-600" />
                                    Admin Workflow Status
                                </div>
                                <select
                                    value={idea.status}
                                    disabled={isUpdatingStatus}
                                    onChange={(e) =>
                                        handleQuickStatusChange(
                                            e.target.value as IdeaStatus
                                        )
                                    }
                                    aria-label="Update idea status"
                                    className="rounded-lg border border-indigo-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-800 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none disabled:opacity-60"
                                >
                                    {IDEA_STATUSES.map((s) => (
                                        <option key={s} value={s}>
                                            {s}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>
                    )}
                </div>

                {/* Action footer */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/70 px-6 py-4">
                    <button
                        type="button"
                        disabled={isVoting || hasVoted}
                        onClick={() => onVote(idea)}
                        className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-semibold transition cursor-pointer disabled:cursor-default ${
                            hasVoted
                                ? "border-indigo-200 bg-indigo-50 text-indigo-700"
                                : "border-slate-200 bg-white text-slate-800 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
                        }`}
                    >
                        <ChevronUp className="h-4 w-4" />
                        <span>
                            {hasVoted ? "Voted" : "Upvote"} ({idea.votes})
                        </span>
                    </button>

                    {canManage && (
                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                onClick={() => {
                                    onClose();
                                    onEdit(idea);
                                }}
                                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 cursor-pointer"
                            >
                                <Pencil className="h-4 w-4" />
                                Edit
                            </button>

                            {confirmingDelete ? (
                                <div className="flex items-center gap-1.5">
                                    <button
                                        type="button"
                                        disabled={isDeleting}
                                        onClick={handleDelete}
                                        className="rounded-lg bg-rose-600 px-3.5 py-2 text-sm font-medium text-white transition hover:bg-rose-700 disabled:opacity-60 cursor-pointer"
                                    >
                                        {isDeleting
                                            ? "Deleting..."
                                            : "Confirm Delete"}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setConfirmingDelete(false)
                                        }
                                        className="rounded-lg px-2.5 py-2 text-sm text-slate-500 hover:bg-slate-200/60 cursor-pointer"
                                    >
                                        Cancel
                                    </button>
                                </div>
                            ) : (
                                <button
                                    type="button"
                                    onClick={() => setConfirmingDelete(true)}
                                    className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-sm font-medium text-rose-700 transition hover:bg-rose-100 cursor-pointer"
                                >
                                    <Trash2 className="h-4 w-4" />
                                    Delete
                                </button>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
