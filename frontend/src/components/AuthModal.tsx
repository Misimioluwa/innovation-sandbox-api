import { useEffect, useState, type FormEvent } from "react";
import { AlertCircle, Eye, EyeOff, Lock, Mail, User, X } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { ApiClientError } from "../api/client";
import { FIELD_LIMITS } from "../types/api";

interface AuthModalProps {
    isOpen: boolean;
    initialMode: "login" | "register";
    onClose: () => void;
    onSuccess: (message: string) => void;
}

export function AuthModal({
    isOpen,
    initialMode,
    onClose,
    onSuccess
}: AuthModalProps) {
    const { login, register } = useAuth();
    const [mode, setMode] = useState<"login" | "register">(initialMode);
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    useEffect(() => {
        if (!isOpen) return;
        setMode(initialMode);
        setError(null);
        setPassword("");
        setShowPassword(false);
    }, [isOpen, initialMode]);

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

        if (
            password.length < FIELD_LIMITS.passwordMin ||
            password.length > FIELD_LIMITS.passwordMax
        ) {
            setError(
                `Password must be between ${FIELD_LIMITS.passwordMin} and ${FIELD_LIMITS.passwordMax} characters.`
            );
            return;
        }

        setIsSubmitting(true);
        try {
            if (mode === "register") {
                const user = await register({
                    name: name.trim(),
                    email: email.trim(),
                    password
                });
                onSuccess(`Welcome, ${user.name}! Your account is ready.`);
            } else {
                const user = await login({
                    email: email.trim(),
                    password
                });
                onSuccess(`Welcome back, ${user.name}!`);
            }
            onClose();
        } catch (err) {
            setError(
                err instanceof ApiClientError
                    ? err.message
                    : "Authentication failed. Please try again."
            );
        } finally {
            setIsSubmitting(false);
        }
    }

    const passwordMeetsMin = password.length >= FIELD_LIMITS.passwordMin;

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="auth-modal-title"
            className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
            onClick={(e) => {
                if (e.target === e.currentTarget) onClose();
            }}
        >
            <div className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl">
                <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
                    <h2
                        id="auth-modal-title"
                        className="text-lg font-bold text-slate-900"
                    >
                        {mode === "login"
                            ? "Sign in to Innovation Sandbox"
                            : "Create your account"}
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

                {/* Mode switcher */}
                <div className="px-6 pt-5">
                    <div className="grid grid-cols-2 rounded-lg bg-slate-100 p-1">
                        <button
                            type="button"
                            onClick={() => {
                                setMode("login");
                                setError(null);
                            }}
                            className={`rounded-md py-1.5 text-sm font-medium transition cursor-pointer ${
                                mode === "login"
                                    ? "bg-white text-slate-900 shadow-xs"
                                    : "text-slate-600 hover:text-slate-900"
                            }`}
                        >
                            Sign In
                        </button>
                        <button
                            type="button"
                            onClick={() => {
                                setMode("register");
                                setError(null);
                            }}
                            className={`rounded-md py-1.5 text-sm font-medium transition cursor-pointer ${
                                mode === "register"
                                    ? "bg-white text-slate-900 shadow-xs"
                                    : "text-slate-600 hover:text-slate-900"
                            }`}
                        >
                            Register
                        </button>
                    </div>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4 px-6 py-5">
                    {error && (
                        <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800">
                            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                            <span>{error}</span>
                        </div>
                    )}

                    {mode === "register" && (
                        <div>
                            <label
                                htmlFor="auth-name"
                                className="mb-1 block text-sm font-medium text-slate-700"
                            >
                                Full Name
                            </label>
                            <div className="relative">
                                <User className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                                <input
                                    id="auth-name"
                                    type="text"
                                    required
                                    maxLength={FIELD_LIMITS.name}
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    placeholder="Jane Doe"
                                    className="w-full rounded-lg border border-slate-200 py-2 pr-3.5 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
                                />
                            </div>
                        </div>
                    )}

                    <div>
                        <label
                            htmlFor="auth-email"
                            className="mb-1 block text-sm font-medium text-slate-700"
                        >
                            Email
                        </label>
                        <div className="relative">
                            <Mail className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                            <input
                                id="auth-email"
                                type="email"
                                required
                                maxLength={FIELD_LIMITS.email}
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                placeholder="you@example.com"
                                className="w-full rounded-lg border border-slate-200 py-2 pr-3.5 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
                            />
                        </div>
                    </div>

                    <div>
                        <label
                            htmlFor="auth-password"
                            className="mb-1 block text-sm font-medium text-slate-700"
                        >
                            Password
                        </label>
                        <div className="relative">
                            <Lock className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                            <input
                                id="auth-password"
                                type={showPassword ? "text" : "password"}
                                required
                                minLength={FIELD_LIMITS.passwordMin}
                                maxLength={FIELD_LIMITS.passwordMax}
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                placeholder="At least 15 characters"
                                className="w-full rounded-lg border border-slate-200 py-2 pr-10 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
                            />
                            <button
                                type="button"
                                onClick={() => setShowPassword((prev) => !prev)}
                                aria-label={
                                    showPassword
                                        ? "Hide password"
                                        : "Show password"
                                }
                                className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
                            >
                                {showPassword ? (
                                    <EyeOff className="h-4 w-4" />
                                ) : (
                                    <Eye className="h-4 w-4" />
                                )}
                            </button>
                        </div>
                        <p
                            className={`mt-1.5 text-xs ${
                                password.length === 0
                                    ? "text-slate-400"
                                    : passwordMeetsMin
                                      ? "text-emerald-600"
                                      : "text-amber-600"
                            }`}
                        >
                            {password.length}/{FIELD_LIMITS.passwordMin}+
                            characters required
                        </p>
                    </div>

                    <button
                        type="submit"
                        disabled={isSubmitting}
                        className="w-full rounded-lg bg-indigo-600 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-60 cursor-pointer"
                    >
                        {isSubmitting
                            ? mode === "login"
                                ? "Signing in..."
                                : "Creating account..."
                            : mode === "login"
                              ? "Sign In"
                              : "Create Account"}
                    </button>
                </form>
            </div>
        </div>
    );
}
