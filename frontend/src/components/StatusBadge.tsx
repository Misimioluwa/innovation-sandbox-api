import type { IdeaStatus } from "../types/api";

const STATUS_STYLES: Record<IdeaStatus, { badge: string; dot: string }> = {
    Submitted: {
        badge: "bg-slate-100 text-slate-700 ring-slate-200",
        dot: "bg-slate-400"
    },
    "Under Review": {
        badge: "bg-amber-50 text-amber-800 ring-amber-200",
        dot: "bg-amber-500"
    },
    Approved: {
        badge: "bg-emerald-50 text-emerald-800 ring-emerald-200",
        dot: "bg-emerald-500"
    },
    Rejected: {
        badge: "bg-rose-50 text-rose-800 ring-rose-200",
        dot: "bg-rose-500"
    },
    Completed: {
        badge: "bg-indigo-50 text-indigo-800 ring-indigo-200",
        dot: "bg-indigo-500"
    }
};

interface StatusBadgeProps {
    status: IdeaStatus;
}

export function StatusBadge({ status }: StatusBadgeProps) {
    const style = STATUS_STYLES[status];

    return (
        <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${style.badge}`}
        >
            <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
            {status}
        </span>
    );
}
