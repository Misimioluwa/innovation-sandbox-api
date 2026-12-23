import { ArrowDownWideNarrow, RotateCcw, Search, X } from "lucide-react";
import { IDEA_STATUSES, type IdeaStatus } from "../types/api";

interface FilterBarProps {
    search: string;
    category: string;
    status: IdeaStatus | "";
    sortByVotes: boolean;
    categories: string[];
    onSearchChange: (value: string) => void;
    onCategoryChange: (value: string) => void;
    onStatusChange: (value: IdeaStatus | "") => void;
    onSortToggle: () => void;
    onReset: () => void;
}

export function FilterBar({
    search,
    category,
    status,
    sortByVotes,
    categories,
    onSearchChange,
    onCategoryChange,
    onStatusChange,
    onSortToggle,
    onReset
}: FilterBarProps) {
    const hasActiveFilters =
        search.trim() !== "" ||
        category !== "" ||
        status !== "" ||
        sortByVotes;

    return (
        <section
            aria-label="Filter and sort ideas"
            className="rounded-xl border border-slate-200/80 bg-white p-3.5 shadow-xs"
        >
            <div className="flex flex-col gap-3 md:flex-row md:items-center">
                {/* Search input */}
                <div className="relative flex-1">
                    <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                        type="text"
                        value={search}
                        onChange={(e) => onSearchChange(e.target.value)}
                        placeholder="Search ideas by title or description..."
                        aria-label="Search ideas"
                        className="w-full rounded-lg border border-slate-200 bg-slate-50/60 py-2 pr-8 pl-9 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
                    />
                    {search && (
                        <button
                            type="button"
                            onClick={() => onSearchChange("")}
                            aria-label="Clear search"
                            className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                        >
                            <X className="h-3.5 w-3.5" />
                        </button>
                    )}
                </div>

                {/* Category filter */}
                <select
                    value={category}
                    onChange={(e) => onCategoryChange(e.target.value)}
                    aria-label="Filter by category"
                    className="rounded-lg border border-slate-200 bg-slate-50/60 px-3 py-2 text-sm text-slate-700 transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:outline-none md:w-48"
                >
                    <option value="">All Categories</option>
                    {categories.map((cat) => (
                        <option key={cat} value={cat}>
                            {cat}
                        </option>
                    ))}
                </select>

                {/* Status filter */}
                <select
                    value={status}
                    onChange={(e) =>
                        onStatusChange(e.target.value as IdeaStatus | "")
                    }
                    aria-label="Filter by status"
                    className="rounded-lg border border-slate-200 bg-slate-50/60 px-3 py-2 text-sm text-slate-700 transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:outline-none md:w-44"
                >
                    <option value="">All Statuses</option>
                    {IDEA_STATUSES.map((s) => (
                        <option key={s} value={s}>
                            {s}
                        </option>
                    ))}
                </select>

                {/* Sort by votes toggle */}
                <button
                    type="button"
                    onClick={onSortToggle}
                    aria-pressed={sortByVotes}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-lg border px-3.5 py-2 text-sm font-medium transition cursor-pointer ${
                        sortByVotes
                            ? "border-indigo-200 bg-indigo-50 text-indigo-700"
                            : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                    }`}
                >
                    <ArrowDownWideNarrow className="h-4 w-4" />
                    Top Voted
                </button>

                {hasActiveFilters && (
                    <button
                        type="button"
                        onClick={onReset}
                        title="Reset all filters"
                        className="inline-flex items-center justify-center gap-1 rounded-lg px-2.5 py-2 text-sm font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 cursor-pointer"
                    >
                        <RotateCcw className="h-4 w-4" />
                        <span className="md:hidden">Reset</span>
                    </button>
                )}
            </div>
        </section>
    );
}
