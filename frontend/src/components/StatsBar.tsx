import { CheckCircle2, Clock, Flame, Layers } from "lucide-react";
import type { Idea } from "../types/api";

interface StatsBarProps {
    ideas: Idea[];
}

export function StatsBar({ ideas }: StatsBarProps) {
    const totalIdeas = ideas.length;
    const totalVotes = ideas.reduce((sum, idea) => sum + idea.votes, 0);
    const inReview = ideas.filter((i) => i.status === "Under Review").length;
    const approvedOrDone = ideas.filter(
        (i) => i.status === "Approved" || i.status === "Completed"
    ).length;

    const stats = [
        {
            label: "Total Ideas",
            value: totalIdeas,
            icon: Layers,
            accent: "bg-indigo-50 text-indigo-600"
        },
        {
            label: "Total Votes",
            value: totalVotes,
            icon: Flame,
            accent: "bg-orange-50 text-orange-600"
        },
        {
            label: "Under Review",
            value: inReview,
            icon: Clock,
            accent: "bg-amber-50 text-amber-600"
        },
        {
            label: "Approved & Done",
            value: approvedOrDone,
            icon: CheckCircle2,
            accent: "bg-emerald-50 text-emerald-600"
        }
    ];

    return (
        <section
            aria-label="Idea statistics"
            className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4"
        >
            {stats.map(({ label, value, icon: Icon, accent }) => (
                <div
                    key={label}
                    className="flex items-center gap-3.5 rounded-xl border border-slate-200/80 bg-white p-4 shadow-xs"
                >
                    <div
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${accent}`}
                    >
                        <Icon className="h-5 w-5" />
                    </div>
                    <div>
                        <p className="text-xs font-medium text-slate-500">
                            {label}
                        </p>
                        <p className="text-xl font-bold tracking-tight text-slate-900">
                            {value}
                        </p>
                    </div>
                </div>
            ))}
        </section>
    );
}
