import { useEffect, useState, type FormEvent } from "react";
import { AlertCircle, ShieldCheck, X } from "lucide-react";
import {
    FIELD_LIMITS,
    IDEA_STATUSES,
    type CreateIdeaInput,
    type Idea,
    type IdeaStatus,
    type UpdateIdeaInput
} from "../types/api";
import { ApiClientError } from "../api/client";

interface IdeaFormModalProps {
    isOpen: boolean;
    editingIdea: Idea | null;
    isAdmin: boolean;
    suggestedCategories: string[];
    onClose: () => void;
    onCreate: (input: CreateIdeaInput) => Promise<void>;
    onUpdate: (id: number, updates: UpdateIdeaInput) => Promise<void>;
}

export function IdeaFormModal({
    isOpen,
    editingIdea,
    isAdmin,
    suggestedCategories,
    onClose,
    onCreate,
    onUpdate
}: IdeaFormModalProps) {
    const [title, setTitle] = useState("");
    const [category, setCategory] = useState("");
    const [description, setDescription] = useState("");
    const [status, setStatus] = useState<IdeaStatus>("Submitted");
    const [error, setError] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    useEffect(() => {
        if (!isOpen) return;

        if (editingIdea) {
            setTitle(editingIdea.title);
            setCategory(editingIdea.category);
            setDescription(editingIdea.description);
            setStatus(editingIdea.status);
        } else {
            setTitle("");
            setCategory("");
            setDescription("");
            setStatus("Submitted");
        }
        setError(null);
    }, [isOpen, editingIdea]);

    useEffect(() => {
        if (!isOpen) return;
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") onClose();
        };
        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [isOpen, onClose]);

    if (!isOpen) {
        return null;
    }

    async function handleSubmit(e: FormEvent) {
        e.preventDefault();
        setError(null);

        const trimmedTitle = title.trim();
        const trimmedCategory = category.trim();
        const trimmedDescription = description.trim();

        if (!trimmedTitle || trimmedTitle.length > FIELD_LIMITS.title) {
            setError(
                `Title must be between 1 and ${FIELD_LIMITS.title} characters.`
            );
            return;
        }
        if (
            !trimmedCategory ||
            trimmedCategory.length > FIELD_LIMITS.category
        ) {
            setError(
                `Category must be between 1 and ${FIELD_LIMITS.category} characters.`
            );
            return;
        }
        if (!trimmedDescription) {
            setError("Description is required.");
            return;
        }

        setIsSubmitting(true);
        try {
            if (editingIdea) {
                // Only send fields that actually changed; never send `status` for non-admins.
                const updates: UpdateIdeaInput = {};
                if (trimmedTitle !== editingIdea.title) {
                    updates.title = trimmedTitle;
                }
                if (trimmedCategory !== editingIdea.category) {
                    updates.category = trimmedCategory;
                }
                if (trimmedDescription !== editingIdea.description) {
                    updates.description = trimmedDescription;
                }
                if (isAdmin && status !== editingIdea.status) {
                    updates.status = status;
                }

                if (Object.keys(updates).length === 0) {
                    onClose();
                    return;
                }

                await onUpdate(editingIdea.id, updates);
            } else {
                await onCreate({
                    title: trimmedTitle,
                    category: trimmedCategory,
                    description: trimmedDescription
                });
            }
            onClose();
        } catch (err) {
            setError(
                err instanceof ApiClientError
                    ? err.message
                    : "Something went wrong. Please try again."
            );
        } finally {
            setIsSubmitting(false);
        }
    }

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="idea-form-title"
            className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
            onClick={(e) => {
                if (e.target === e.currentTarget) onClose();
            }}
        >
            <div className="w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl">
                <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
                    <h2
                        id="idea-form-title"
                        className="text-lg font-bold text-slate-900"
                    >
                        {editingIdea ? "Edit Idea" : "Submit a New Idea"}
                    </h2>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close modal"
                        className="rounded-lg p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
                    >
                        <X className="h-5 w-5" />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4 px-6 py-5">
                    {error && (
                        <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800">
                            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                            <span>{error}</span>
                        </div>
                    )}

                    {/* Title */}
                    <div>
                        <div className="mb-1 flex items-center justify-between">
                            <label
                                htmlFor="idea-title"
                                className="text-sm font-medium text-slate-700"
                            >
                                Title
                            </label>
                            <span className="text-xs text-slate-400">
                                {title.trim().length}/{FIELD_LIMITS.title}
                            </span>
                        </div>
                        <input
                            id="idea-title"
                            type="text"
                            required
                            maxLength={FIELD_LIMITS.title}
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            placeholder="e.g. AI-Powered Travel Itinerary Planner"
                            className="w-full rounded-lg border border-slate-200 px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
                        />
                    </div>

                    {/* Category with datalist suggestions */}
                    <div>
                        <div className="mb-1 flex items-center justify-between">
                            <label
                                htmlFor="idea-category"
                                className="text-sm font-medium text-slate-700"
                            >
                                Category
                            </label>
                            <span className="text-xs text-slate-400">
                                {category.trim().length}/{FIELD_LIMITS.category}
                            </span>
                        </div>
                        <input
                            id="idea-category"
                            type="text"
                            list="category-suggestions"
                            required
                            maxLength={FIELD_LIMITS.category}
                            value={category}
                            onChange={(e) => setCategory(e.target.value)}
                            placeholder="e.g. Artificial Intelligence, Cloud Computing"
                            className="w-full rounded-lg border border-slate-200 px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
                        />
                        <datalist id="category-suggestions">
                            {suggestedCategories.map((cat) => (
                                <option key={cat} value={cat} />
                            ))}
                        </datalist>
                    </div>

                    {/* Description */}
                    <div>
                        <label
                            htmlFor="idea-description"
                            className="mb-1 block text-sm font-medium text-slate-700"
                        >
                            Description
                        </label>
                        <textarea
                            id="idea-description"
                            rows={4}
                            required
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            placeholder="Explain the problem, proposed solution, and expected impact..."
                            className="w-full resize-y rounded-lg border border-slate-200 px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
                        />
                    </div>

                    {/* Admin-only status control when editing */}
                    {editingIdea && isAdmin && (
                        <div className="rounded-lg border border-indigo-100 bg-indigo-50/50 p-3.5">
                            <label
                                htmlFor="idea-status"
                                className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-indigo-900"
                            >
                                <ShieldCheck className="h-4 w-4 text-indigo-600" />
                                Status (Admin Only)
                            </label>
                            <select
                                id="idea-status"
                                value={status}
                                onChange={(e) =>
                                    setStatus(e.target.value as IdeaStatus)
                                }
                                className="w-full rounded-lg border border-indigo-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
                            >
                                {IDEA_STATUSES.map((s) => (
                                    <option key={s} value={s}>
                                        {s}
                                    </option>
                                ))}
                            </select>
                        </div>
                    )}

                    <div className="flex items-center justify-end gap-2 pt-2">
                        <button
                            type="button"
                            onClick={onClose}
                            className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 cursor-pointer"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={isSubmitting}
                            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-60 cursor-pointer"
                        >
                            {isSubmitting
                                ? "Saving..."
                                : editingIdea
                                  ? "Save Changes"
                                  : "Submit Idea"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
