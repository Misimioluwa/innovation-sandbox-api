import { AlertCircle, CheckCircle2, X } from "lucide-react";

export interface ToastMessage {
    id: number;
    type: "success" | "error";
    text: string;
}

interface ToastContainerProps {
    toasts: ToastMessage[];
    onDismiss: (id: number) => void;
}

export function ToastContainer({ toasts, onDismiss }: ToastContainerProps) {
    if (toasts.length === 0) {
        return null;
    }

    return (
        <div
            aria-live="polite"
            className="fixed right-4 bottom-4 z-50 flex max-w-sm flex-col gap-2"
        >
            {toasts.map((toast) => (
                <div
                    key={toast.id}
                    className={`flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm font-medium shadow-lg ${
                        toast.type === "success"
                            ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                            : "border-rose-200 bg-rose-50 text-rose-900"
                    }`}
                >
                    {toast.type === "success" ? (
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                    ) : (
                        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                    )}
                    <span className="flex-1">{toast.text}</span>
                    <button
                        type="button"
                        onClick={() => onDismiss(toast.id)}
                        aria-label="Dismiss notification"
                        className="rounded p-0.5 opacity-60 transition hover:opacity-100 cursor-pointer"
                    >
                        <X className="h-3.5 w-3.5" />
                    </button>
                </div>
            ))}
        </div>
    );
}
