import { useEffect, useRef, useState } from "react";
import { Html5Qrcode } from "html5-qrcode";
import { X, Camera, AlertCircle, Loader2 } from "lucide-react";

export default function BarcodeScanner({ open, onDetected, onClose }) {
    const scannerRef = useRef(null);
    const containerIdRef = useRef(`scanner-${Math.random().toString(36).slice(2)}`);
    const [error, setError] = useState("");
    const [starting, setStarting] = useState(true);

    useEffect(() => {
        if (!open) return;

        let mounted = true;
        setError("");
        setStarting(true);

        const scanner = new Html5Qrcode(containerIdRef.current);
        scannerRef.current = scanner;

        scanner
            .start(
                { facingMode: "environment" },
                {
                    fps: 10,
                    qrbox: { width: 280, height: 160 },
                    aspectRatio: 1.777,
                },
                (decodedText) => {
                    if (!mounted) return;
                    onDetected(decodedText);
                    stopScanner().then(() => onClose());
                },
                () => {
                    // per-frame failure, ignore
                }
            )
            .then(() => {
                if (mounted) setStarting(false);
            })
            .catch((err) => {
                if (mounted) {
                    setError(
                        err?.message?.includes("permission")
                            ? "Camera permission denied. Allow camera access and try again."
                            : "Could not start camera. " + (err?.message || "")
                    );
                    setStarting(false);
                }
            });

        async function stopScanner() {
            try {
                if (scannerRef.current && scannerRef.current.isScanning) {
                    await scannerRef.current.stop();
                    await scannerRef.current.clear();
                }
            } catch {
                // ignore
            }
            scannerRef.current = null;
        }

        return () => {
            mounted = false;
            stopScanner();
        };
    }, [open]);

    if (!open) return null;

    return (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
            <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-lg w-full p-6 border border-slate-200 dark:border-slate-800">
                <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2">
                        <Camera size={18} className="text-emerald-600 dark:text-emerald-400" />
                        <h3 className="font-semibold text-slate-900 dark:text-white">
                            Scan Barcode
                        </h3>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                    >
                        <X size={16} />
                    </button>
                </div>

                {error ? (
                    <div className="flex items-start gap-2 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/40 text-red-700 dark:text-red-300 text-sm rounded-lg px-4 py-3">
                        <AlertCircle size={16} className="shrink-0 mt-0.5" />
                        <span>{error}</span>
                    </div>
                ) : (
                    <>
                        <div className="relative bg-black rounded-xl overflow-hidden aspect-video">
                            <div id={containerIdRef.current} className="w-full h-full" />
                            {starting && (
                                <div className="absolute inset-0 flex items-center justify-center text-white">
                                    <Loader2 className="animate-spin mr-2" size={18} />
                                    Starting camera...
                                </div>
                            )}
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-3 text-center">
                            Point the camera at a barcode. It will be detected automatically.
                        </p>
                    </>
                )}
            </div>
        </div>
    );
}