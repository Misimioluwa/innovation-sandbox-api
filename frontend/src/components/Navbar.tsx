import { Lightbulb, LogOut, Plus, ShieldCheck, User } from "lucide-react";
import { useAuth } from "../context/AuthContext";

interface NavbarProps {
    apiHealthy: boolean | null;
    onOpenCreate: () => void;
    onOpenAuth: (mode: "login" | "register") => void;
}

export function Navbar({
    apiHealthy,
    onOpenCreate,
    onOpenAuth
}: NavbarProps) {
    const { user, logout } = useAuth();

    return (
        <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/85 backdrop-blur-md">
            <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
                {/* Brand & API status indicator */}
                <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm shadow-indigo-600/20">
                        <Lightbulb className="h-5 w-5" />
                    </div>
                    <div>
                        <div className="flex items-center gap-2">
                            <h1 className="text-base font-bold tracking-tight text-slate-900 sm:text-lg">
                                Innovation Sandbox
                            </h1>
                            {apiHealthy !== null && (
                                <span
                                    title={
                                        apiHealthy
                                            ? "API connected"
                                            : "API unreachable"
                                    }
                                    className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ${
                                        apiHealthy
                                            ? "bg-emerald-50 text-emerald-700"
                                            : "bg-rose-50 text-rose-700"
                                    }`}
                                >
                                    <span
                                        className={`h-1.5 w-1.5 rounded-full ${
                                            apiHealthy
                                                ? "bg-emerald-500"
                                                : "bg-rose-500"
                                        }`}
                                    />
                                    {apiHealthy ? "Live" : "Offline"}
                                </span>
                            )}
                        </div>
                        <p className="hidden text-xs text-slate-500 sm:block">
                            Pitch ideas, vote for priorities, and track progress
                        </p>
                    </div>
                </div>

                {/* Primary actions & user controls */}
                <div className="flex items-center gap-2 sm:gap-3">
                    <button
                        type="button"
                        onClick={onOpenCreate}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-indigo-700 active:scale-[0.98] cursor-pointer"
                    >
                        <Plus className="h-4 w-4" />
                        <span className="hidden sm:inline">Submit Idea</span>
                        <span className="sm:hidden">New</span>
                    </button>

                    {user ? (
                        <div className="flex items-center gap-2">
                            <div className="hidden items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 sm:flex">
                                {user.role === "admin" ? (
                                    <ShieldCheck className="h-4 w-4 text-indigo-600" />
                                ) : (
                                    <User className="h-4 w-4 text-slate-500" />
                                )}
                                <span className="max-w-[140px] truncate text-sm font-medium text-slate-700">
                                    {user.name}
                                </span>
                                {user.role === "admin" && (
                                    <span className="rounded bg-indigo-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-indigo-700">
                                        Admin
                                    </span>
                                )}
                            </div>
                            <button
                                type="button"
                                onClick={logout}
                                title="Sign out"
                                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 cursor-pointer"
                            >
                                <LogOut className="h-4 w-4" />
                                <span className="hidden md:inline">Sign Out</span>
                            </button>
                        </div>
                    ) : (
                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                onClick={() => onOpenAuth("login")}
                                className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 cursor-pointer"
                            >
                                Sign In
                            </button>
                            <button
                                type="button"
                                onClick={() => onOpenAuth("register")}
                                className="hidden rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-2 text-sm font-medium text-indigo-700 transition hover:bg-indigo-100 sm:inline-flex cursor-pointer"
                            >
                                Register
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </header>
    );
}
