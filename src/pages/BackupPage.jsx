import { useEffect, useRef, useState } from "react";
import {
    Database,
    Download,
    Upload,
    Loader2,
    AlertCircle,
    CheckCircle2,
    HardDrive,
    Clock,
    RefreshCw,
    ShieldAlert,
} from "lucide-react";
import { backupService } from "../services/backupService";

function formatBytes(bytes) {
    if (bytes === 0 || bytes == null) return "0 B";
    const units = ["B", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return `${(bytes / Math.pow(1024, i)).toFixed(i === 0 ? 0 : 2)} ${units[i]}`;
}

function formatDate(iso) {
    if (!iso) return "—";
    return new Date(iso).toLocaleString();
}

export default function BackupPage() {
    const [info, setInfo] = useState(null);
    const [loadingInfo, setLoadingInfo] = useState(true);
    const [downloading, setDownloading] = useState(false);
    const [restoring, setRestoring] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [selectedFile, setSelectedFile] = useState(null);
    const [showRestoreConfirm, setShowRestoreConfirm] = useState(false);

    const fileInputRef = useRef(null);

    async function loadInfo() {
        setLoadingInfo(true);
        setError("");
        try {
            const data = await backupService.info();
            setInfo(data);
        } catch (err) {
            setError(
                err?.response?.data?.message || err?.message || "Could not load database info."
            );
        } finally {
            setLoadingInfo(false);
        }
    }

    useEffect(() => {
        loadInfo();
    }, []);

    async function handleDownload() {
        setDownloading(true);
        setError("");
        setSuccess("");
        try {
            const response = await backupService.download();

            // Android path: share sheet already fired, response is { filename, data }.
            if (response && typeof response === "object" && response.filename && !response.headers) {
                setSuccess(
                    `Backup ready: ${response.filename}. It was shared from your device — save it to Drive or email.`
                );
                setTimeout(() => setSuccess(""), 8000);
                return;
            }

            // Windows path: axios response, trigger browser download.
            let filename = `pos-backup-${new Date()
                .toISOString()
                .replace(/[:.]/g, "-")
                .slice(0, 19)}.db`;

            const disposition =
                response.headers?.["content-disposition"] ||
                response.headers?.["Content-Disposition"];
            if (disposition) {
                const match = disposition.match(/filename="?([^"]+)"?/);
                if (match && match[1]) filename = match[1];
            }

            const url = window.URL.createObjectURL(new Blob([response.data]));
            const link = document.createElement("a");
            link.href = url;
            link.setAttribute("download", filename);
            document.body.appendChild(link);
            link.click();
            link.parentNode.removeChild(link);
            window.URL.revokeObjectURL(url);

            setSuccess(`Backup downloaded: ${filename}`);
            setTimeout(() => setSuccess(""), 5000);
        } catch (err) {
            setError(
                err?.response?.data?.message || err?.message || "Backup download failed."
            );
        } finally {
            setDownloading(false);
        }
    }

    function handleFileSelect(e) {
        const file = e.target.files?.[0];
        setError("");
        setSuccess("");

        if (!file) {
            setSelectedFile(null);
            return;
        }

        const lower = file.name.toLowerCase();
        if (!lower.endsWith(".db") && !lower.endsWith(".json")) {
            setError("Please select a .db (Windows) or .json (Android) backup file.");
            setSelectedFile(null);
            if (fileInputRef.current) fileInputRef.current.value = "";
            return;
        }

        setSelectedFile(file);
        setShowRestoreConfirm(true);
    }

    async function handleRestore() {
        if (!selectedFile) return;

        setRestoring(true);
        setError("");
        setSuccess("");
        setShowRestoreConfirm(false);

        try {
            const result = await backupService.restore(selectedFile);
            setSuccess(result.message || "Restore successful.");
            setSelectedFile(null);
            if (fileInputRef.current) fileInputRef.current.value = "";
            await loadInfo();
        } catch (err) {
            const data = err?.response?.data;
            if (data?.problems?.length) {
                setError(`${data.message} ${data.problems.join(" ")}`);
            } else {
                setError(data?.message || err?.message || "Restore failed.");
            }
        } finally {
            setRestoring(false);
        }
    }

    function cancelRestore() {
        setShowRestoreConfirm(false);
        setSelectedFile(null);
        if (fileInputRef.current) fileInputRef.current.value = "";
    }

    return (
        <div className="space-y-6 max-w-4xl">
            <div>
                <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
                    Backup &amp; Restore
                </h2>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                    Download a copy of your database, or restore from a previous backup.
                </p>
            </div>

            {error && (
                <div className="flex items-start gap-2 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/40 text-red-700 dark:text-red-300 text-sm rounded-lg px-4 py-3">
                    <AlertCircle size={16} className="shrink-0 mt-0.5" />
                    <span>{error}</span>
                </div>
            )}
            {success && (
                <div className="flex items-start gap-2 bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/40 text-emerald-700 dark:text-emerald-300 text-sm rounded-lg px-4 py-3">
                    <CheckCircle2 size={16} className="shrink-0 mt-0.5" />
                    <span>{success}</span>
                </div>
            )}

            <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
                <div className="flex items-start justify-between mb-5">
                    <div className="flex items-start gap-3">
                        <div className="w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-300 shrink-0">
                            <Database size={18} />
                        </div>
                        <div>
                            <h3 className="font-semibold text-slate-900 dark:text-white">
                                Database
                            </h3>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                Current live database status.
                            </p>
                        </div>
                    </div>
                    <button
                        onClick={loadInfo}
                        disabled={loadingInfo}
                        className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                        title="Refresh"
                    >
                        <RefreshCw size={16} className={loadingInfo ? "animate-spin" : ""} />
                    </button>
                </div>

                {loadingInfo ? (
                    <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
                        <Loader2 className="animate-spin" size={16} /> Loading...
                    </div>
                ) : info ? (
                    <dl className="grid grid-cols-1 sm:grid-cols-3 gap-y-3 gap-x-6 text-sm">
                        <div>
                            <dt className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400 text-xs">
                                <HardDrive size={12} /> File
                            </dt>
                            <dd className="text-slate-900 dark:text-white font-mono mt-0.5">
                                {info.filename}
                            </dd>
                        </div>
                        <div>
                            <dt className="text-slate-500 dark:text-slate-400 text-xs">Size</dt>
                            <dd className="text-slate-900 dark:text-white mt-0.5">
                                {info.sizeBytes == null ? "—" : formatBytes(info.sizeBytes)}
                            </dd>
                        </div>
                        <div>
                            <dt className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400 text-xs">
                                <Clock size={12} /> Last Modified
                            </dt>
                            <dd className="text-slate-900 dark:text-white mt-0.5">
                                {formatDate(info.lastModified)}
                            </dd>
                        </div>
                    </dl>
                ) : (
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                        No database info available.
                    </p>
                )}
            </section>

            <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
                <div className="flex items-start gap-3 mb-5">
                    <div className="w-9 h-9 rounded-lg bg-emerald-100 dark:bg-emerald-500/10 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shrink-0">
                        <Download size={18} />
                    </div>
                    <div>
                        <h3 className="font-semibold text-slate-900 dark:text-white">
                            Download Backup
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                            Save a complete copy of the database.
                        </p>
                    </div>
                </div>

                <button
                    onClick={handleDownload}
                    disabled={downloading}
                    className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 disabled:cursor-not-allowed text-white font-semibold px-5 py-2.5 rounded-lg transition"
                >
                    {downloading ? (
                        <><Loader2 className="animate-spin" size={16} /> Preparing...</>
                    ) : (
                        <><Download size={16} /> Download Backup</>
                    )}
                </button>

                <p className="text-xs text-slate-500 dark:text-slate-400 mt-3">
                    Tip: store backups somewhere off this device (USB drive, cloud storage).
                </p>
            </section>

            <section className="bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-500/30 rounded-xl p-6">
                <div className="flex items-start gap-3 mb-5">
                    <div className="w-9 h-9 rounded-lg bg-amber-100 dark:bg-amber-500/10 flex items-center justify-center text-amber-600 dark:text-amber-400 shrink-0">
                        <Upload size={18} />
                    </div>
                    <div>
                        <h3 className="font-semibold text-slate-900 dark:text-white">
                            Restore from Backup
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                            Replace the current database with a previous backup.
                        </p>
                    </div>
                </div>

                <div className="flex items-start gap-2 bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 text-amber-800 dark:text-amber-300 text-xs rounded-lg px-3 py-2 mb-5">
                    <ShieldAlert size={14} className="shrink-0 mt-0.5" />
                    <span>
                        Warning: restoring will <strong>replace all current data</strong>.
                        Any changes made after the backup was taken will be lost.
                    </span>
                </div>

                <label className="block">
                    <span className="text-sm font-medium text-slate-700 dark:text-slate-300 block mb-2">
                        Choose a backup file (.db or .json)
                    </span>
                    <input
                        ref={fileInputRef}
                        type="file"
                        accept=".db,.json"
                        onChange={handleFileSelect}
                        disabled={restoring}
                        className="block w-full text-sm text-slate-700 dark:text-slate-300 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-slate-100 dark:file:bg-slate-800 file:text-slate-700 dark:file:text-slate-200 hover:file:bg-slate-200 dark:hover:file:bg-slate-700 file:cursor-pointer cursor-pointer"
                    />
                </label>

                {restoring && (
                    <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400 mt-4">
                        <Loader2 className="animate-spin" size={16} /> Restoring database...
                    </div>
                )}
            </section>

            {showRestoreConfirm && selectedFile && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-md w-full p-6 border border-slate-200 dark:border-slate-800">
                        <div className="flex items-start gap-3 mb-4">
                            <div className="w-10 h-10 rounded-lg bg-red-100 dark:bg-red-500/10 flex items-center justify-center text-red-600 dark:text-red-400 shrink-0">
                                <ShieldAlert size={20} />
                            </div>
                            <div>
                                <h3 className="font-semibold text-slate-900 dark:text-white">
                                    Confirm Restore
                                </h3>
                                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                                    This cannot be undone.
                                </p>
                            </div>
                        </div>

                        <p className="text-sm text-slate-700 dark:text-slate-300 mb-2">
                            You're about to restore from:
                        </p>
                        <div className="bg-slate-50 dark:bg-slate-800 rounded-lg px-3 py-2 mb-4">
                            <div className="text-xs text-slate-500 dark:text-slate-400">File</div>
                            <div className="text-sm font-mono text-slate-900 dark:text-white truncate">
                                {selectedFile.name}
                            </div>
                            <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                                {formatBytes(selectedFile.size)}
                            </div>
                        </div>

                        <p className="text-sm text-slate-700 dark:text-slate-300 mb-6">
                            All current data will be <strong>replaced</strong>. Continue?
                        </p>

                        <div className="flex justify-end gap-3">
                            <button
                                type="button"
                                onClick={cancelRestore}
                                className="px-4 py-2 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                onClick={handleRestore}
                                className="px-4 py-2 rounded-lg text-sm font-semibold bg-red-600 hover:bg-red-700 text-white transition"
                            >
                                Yes, Restore
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}