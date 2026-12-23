import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Lightbulb, Plus, RefreshCw } from "lucide-react";
import { fetchHealth } from "./api/auth";
import { ApiClientError } from "./api/client";
import {
    createIdea,
    deleteIdea,
    fetchIdeas,
    updateIdea,
    voteForIdea
} from "./api/ideas";
import { AuthModal } from "./components/AuthModal";
import { FilterBar } from "./components/FilterBar";
import { IdeaCard } from "./components/IdeaCard";
import { IdeaDetailModal } from "./components/IdeaDetailModal";
import { IdeaFormModal } from "./components/IdeaFormModal";
import { Navbar } from "./components/Navbar";
import { StatsBar } from "./components/StatsBar";
import { ToastContainer, type ToastMessage } from "./components/Toast";
import { useAuth } from "./context/AuthContext";
import type {
    CreateIdeaInput,
    Idea,
    IdeaStatus,
    UpdateIdeaInput
} from "./types/api";

export default function App() {
    const { user, isBootstrapping } = useAuth();

    // Server data & loading/error state
    const [ideas, setIdeas] = useState<Idea[]>([]);
    const [allCategories, setAllCategories] = useState<string[]>([]);
    const [isLoadingIdeas, setIsLoadingIdeas] = useState(true);
    const [loadError, setLoadError] = useState<string | null>(null);
    const [apiHealthy, setApiHealthy] = useState<boolean | null>(null);

    // Filter & sort state (synced to GET /api/ideas query params)
    const [search, setSearch] = useState("");
    const [debouncedSearch, setDebouncedSearch] = useState("");
    const [category, setCategory] = useState("");
    const [status, setStatus] = useState<IdeaStatus | "">("");
    const [sortByVotes, setSortByVotes] = useState(false);

    // Voting state tracked per session (backend also enforces uniqueness via 409)
    const [votedIds, setVotedIds] = useState<Set<number>>(new Set());
    const [votingIds, setVotingIds] = useState<Set<number>>(new Set());

    // Modal state
    const [selectedIdea, setSelectedIdea] = useState<Idea | null>(null);
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editingIdea, setEditingIdea] = useState<Idea | null>(null);
    const [authModal, setAuthModal] = useState<{
        open: boolean;
        mode: "login" | "register";
    }>({ open: false, mode: "login" });

    // Toast notification queue
    const [toasts, setToasts] = useState<ToastMessage[]>([]);
    const nextToastId = useRef(1);

    const pushToast = useCallback((type: "success" | "error", text: string) => {
        const id = nextToastId.current++;
        setToasts((prev) => [...prev, { id, type, text }]);
        window.setTimeout(() => {
            setToasts((prev) => prev.filter((t) => t.id !== id));
        }, 4000);
    }, []);

    const dismissToast = useCallback((id: number) => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
    }, []);

    // Clear session-tracked voted IDs whenever the logged-in user changes.
    useEffect(() => {
        setVotedIds(new Set());
    }, [user?.id]);

    // Check API health once on startup.
    useEffect(() => {
        fetchHealth()
            .then((res) => setApiHealthy(res.status === "healthy"))
            .catch(() => setApiHealthy(false));
    }, []);

    // Debounce search input so we don't fire a query on every single keystroke.
    useEffect(() => {
        const timer = window.setTimeout(() => {
            setDebouncedSearch(search);
        }, 250);
        return () => window.clearTimeout(timer);
    }, [search]);

    const loadIdeas = useCallback(async () => {
        setIsLoadingIdeas(true);
        setLoadError(null);

        try {
            const results = await fetchIdeas({
                search: debouncedSearch || undefined,
                category: category || undefined,
                status: status || undefined,
                sort: sortByVotes ? "votes" : undefined
            });
            setIdeas(results);

            // Preserve discovered categories so the dropdown stays populated even when filtered.
            setAllCategories((prev) => {
                const merged = new Set(prev);
                for (const item of results) {
                    merged.add(item.category);
                }
                return Array.from(merged).sort((a, b) => a.localeCompare(b));
            });
        } catch (err) {
            setLoadError(
                err instanceof ApiClientError
                    ? err.message
                    : "Unable to load ideas. Make sure the backend server is running on port 3000."
            );
        } finally {
            setIsLoadingIdeas(false);
        }
    }, [debouncedSearch, category, status, sortByVotes]);

    useEffect(() => {
        loadIdeas();
    }, [loadIdeas]);

    // Keep the open detail modal synced when the underlying idea updates.
    const activeDetailIdea = useMemo(() => {
        if (!selectedIdea) return null;
        return ideas.find((i) => i.id === selectedIdea.id) ?? selectedIdea;
    }, [ideas, selectedIdea]);

    function handleOpenCreate() {
        if (!user) {
            setAuthModal({ open: true, mode: "login" });
            pushToast("error", "Please sign in to submit an idea.");
            return;
        }
        setEditingIdea(null);
        setIsFormOpen(true);
    }

    function handleOpenEdit(idea: Idea) {
        setEditingIdea(idea);
        setIsFormOpen(true);
    }

    async function handleCreateIdea(input: CreateIdeaInput) {
        const created = await createIdea(input);
        pushToast("success", `"${created.title}" submitted!`);
        await loadIdeas();
    }

    async function handleUpdateIdea(id: number, updates: UpdateIdeaInput) {
        const updated = await updateIdea(id, updates);
        setIdeas((prev) =>
            prev.map((item) => (item.id === updated.id ? updated : item))
        );
        if (selectedIdea?.id === updated.id) {
            setSelectedIdea(updated);
        }
        pushToast("success", "Idea updated.");
    }

    async function handleQuickStatusChange(idea: Idea, nextStatus: IdeaStatus) {
        try {
            await handleUpdateIdea(idea.id, { status: nextStatus });
        } catch (err) {
            pushToast(
                "error",
                err instanceof ApiClientError
                    ? err.message
                    : "Failed to update status."
            );
        }
    }

    async function handleDeleteIdea(idea: Idea) {
        try {
            await deleteIdea(idea.id);
            setIdeas((prev) => prev.filter((item) => item.id !== idea.id));
            if (selectedIdea?.id === idea.id) {
                setSelectedIdea(null);
            }
            pushToast("success", `"${idea.title}" deleted.`);
        } catch (err) {
            pushToast(
                "error",
                err instanceof ApiClientError
                    ? err.message
                    : "Failed to delete idea."
            );
        }
    }

    async function handleVote(idea: Idea) {
        if (!user) {
            setAuthModal({ open: true, mode: "login" });
            pushToast("error", "Sign in to vote for ideas.");
            return;
        }

        setVotingIds((prev) => new Set(prev).add(idea.id));
        try {
            const updated = await voteForIdea(idea.id);
            setIdeas((prev) => {
                const next = prev.map((item) =>
                    item.id === updated.id ? updated : item
                );
                return sortByVotes
                    ? [...next].sort((a, b) => b.votes - a.votes || a.id - b.id)
                    : next;
            });
            setVotedIds((prev) => new Set(prev).add(idea.id));
            if (selectedIdea?.id === updated.id) {
                setSelectedIdea(updated);
            }
            pushToast("success", `Voted for "${idea.title}"!`);
        } catch (err) {
            if (err instanceof ApiClientError && err.status === 409) {
                setVotedIds((prev) => new Set(prev).add(idea.id));
                pushToast("error", err.message);
            } else {
                pushToast(
                    "error",
                    err instanceof ApiClientError
                        ? err.message
                        : "Failed to record vote."
                );
            }
        } finally {
            setVotingIds((prev) => {
                const next = new Set(prev);
                next.delete(idea.id);
                return next;
            });
        }
    }

    function handleResetFilters() {
        setSearch("");
        setDebouncedSearch("");
        setCategory("");
        setStatus("");
        setSortByVotes(false);
    }

    return (
        <div className="min-h-screen bg-slate-50 text-slate-900">
            <Navbar
                apiHealthy={apiHealthy}
                onOpenCreate={handleOpenCreate}
                onOpenAuth={(mode) => setAuthModal({ open: true, mode })}
            />

            <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
                {/* Summary statistics */}
                <StatsBar ideas={ideas} />

                {/* Search, filter & sort toolbar */}
                <FilterBar
                    search={search}
                    category={category}
                    status={status}
                    sortByVotes={sortByVotes}
                    categories={allCategories}
                    onSearchChange={setSearch}
                    onCategoryChange={setCategory}
                    onStatusChange={setStatus}
                    onSortToggle={() => setSortByVotes((prev) => !prev)}
                    onReset={handleResetFilters}
                />

                {/* Ideas grid / loading / empty / error states */}
                {loadError ? (
                    <div className="rounded-xl border border-rose-200 bg-white p-8 text-center shadow-xs">
                        <p className="text-sm font-medium text-rose-700">
                            {loadError}
                        </p>
                        <button
                            type="button"
                            onClick={loadIdeas}
                            className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-800 cursor-pointer"
                        >
                            <RefreshCw className="h-4 w-4" />
                            Retry
                        </button>
                    </div>
                ) : isLoadingIdeas || isBootstrapping ? (
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        {Array.from({ length: 6 }).map((_, idx) => (
                            <div
                                key={idx}
                                className="h-48 animate-pulse rounded-xl border border-slate-200/80 bg-white p-5"
                            >
                                <div className="flex justify-between">
                                    <div className="h-5 w-24 rounded-full bg-slate-200" />
                                    <div className="h-10 w-10 rounded-lg bg-slate-200" />
                                </div>
                                <div className="mt-4 h-5 w-3/4 rounded bg-slate-200" />
                                <div className="mt-3 space-y-2">
                                    <div className="h-3.5 w-full rounded bg-slate-100" />
                                    <div className="h-3.5 w-5/6 rounded bg-slate-100" />
                                </div>
                            </div>
                        ))}
                    </div>
                ) : ideas.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
                        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-indigo-50 text-indigo-600">
                            <Lightbulb className="h-6 w-6" />
                        </div>
                        <h3 className="mt-4 text-base font-semibold text-slate-900">
                            No ideas found
                        </h3>
                        <p className="mt-1 text-sm text-slate-500">
                            {search || category || status
                                ? "Try adjusting your filters or search terms."
                                : "Be the first to share an innovation idea with the team."}
                        </p>
                        <div className="mt-5 flex justify-center gap-2">
                            {(search || category || status) && (
                                <button
                                    type="button"
                                    onClick={handleResetFilters}
                                    className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                                >
                                    Clear Filters
                                </button>
                            )}
                            <button
                                type="button"
                                onClick={handleOpenCreate}
                                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 cursor-pointer"
                            >
                                <Plus className="h-4 w-4" />
                                Submit Idea
                            </button>
                        </div>
                    </div>
                ) : (
                    <section
                        aria-label="Ideas list"
                        className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
                    >
                        {ideas.map((idea) => (
                            <IdeaCard
                                key={idea.id}
                                idea={idea}
                                currentUser={user}
                                hasVoted={votedIds.has(idea.id)}
                                isVoting={votingIds.has(idea.id)}
                                onSelect={setSelectedIdea}
                                onVote={handleVote}
                                onEdit={handleOpenEdit}
                                onDelete={(target) => {
                                    // Open the detail modal so destructive deletion always gets explicit confirmation.
                                    setSelectedIdea(target);
                                }}
                            />
                        ))}
                    </section>
                )}
            </main>

            {/* Modals */}
            <IdeaDetailModal
                idea={activeDetailIdea}
                currentUser={user}
                hasVoted={
                    activeDetailIdea
                        ? votedIds.has(activeDetailIdea.id)
                        : false
                }
                isVoting={
                    activeDetailIdea
                        ? votingIds.has(activeDetailIdea.id)
                        : false
                }
                onClose={() => setSelectedIdea(null)}
                onVote={handleVote}
                onEdit={handleOpenEdit}
                onDelete={handleDeleteIdea}
                onStatusChange={handleQuickStatusChange}
            />

            <IdeaFormModal
                isOpen={isFormOpen}
                editingIdea={editingIdea}
                isAdmin={user?.role === "admin"}
                suggestedCategories={allCategories}
                onClose={() => {
                    setIsFormOpen(false);
                    setEditingIdea(null);
                }}
                onCreate={handleCreateIdea}
                onUpdate={handleUpdateIdea}
            />

            <AuthModal
                isOpen={authModal.open}
                initialMode={authModal.mode}
                onClose={() =>
                    setAuthModal((prev) => ({ ...prev, open: false }))
                }
                onSuccess={(msg) => pushToast("success", msg)}
            />

            <ToastContainer toasts={toasts} onDismiss={dismissToast} />
        </div>
    );
}
