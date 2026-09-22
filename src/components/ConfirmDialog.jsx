import { AlertTriangle, Loader2 } from "lucide-react";

export default function ConfirmDialog({
    open,
    title = "Are you sure?",
    message,
    confirmLabel = "Confirm",
    cancelLabel = "Cancel",
    variant = "danger",
    loading = false,
    onConfirm,
    onCancel,
}) {
    if (!open) return null;

    const confirmBtnCls =
        variant === "danger"
            ? "bg-red-600 hover:bg-red-700"
            : "bg-emerald-600 hover:bg-emerald-700";

    const iconBgCls =
        variant === "danger"
            ? "bg-red-100 dark:bg-red-500/10 text-red-600 dark:text-red-400"
            : "bg-emerald-100 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400";

    return (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-md w-full p-6 border border-slate-200 dark:border-slate-800">
                <div className="flex items-start gap-3 mb-4">
                    <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${iconBgCls}`}>
                        <AlertTriangle size={20} />
                    </div>
                    <div>
                        <h3 className="font-semibold text-slate-900 dark:text-white">
                            {title}
                        </h3>
                    </div>
                </div>

                {message && (
                    <div className="text-sm text-slate-700 dark:text-slate-300 mb-6">
                        {message}
                    </div>
                )}

                <div className="flex justify-end gap-3">
                    <button
                        type="button"
                        onClick={onCancel}
                        disabled={loading}
                        className="px-4 py-2 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition disabled:opacity-60"
                    >
                        {cancelLabel}
                    </button>
                    <button
                        type="button"
                        onClick={onConfirm}
                        disabled={loading}
                        className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold text-white transition disabled:opacity-60 disabled:cursor-not-allowed ${confirmBtnCls}`}
                    >
                        {loading && <Loader2 className="animate-spin" size={14} />}
                        {confirmLabel}
                    </button>
                </div>
            </div>
        </div>
    );
}