import { useEffect, useMemo, useState } from "react";
import {
    X, Loader2, AlertCircle, CheckCircle2, Banknote,
    CreditCard, Wallet, Undo2, Printer,
} from "lucide-react";
import { returnsService } from "../services/returnsService";
import Receipt from "./Receipt";
import { printHtml } from "../utils/printReceipt";
import { useRef } from "react";

const REFUND_METHODS = [
    { value: "Cash", label: "Cash", icon: Banknote },
    { value: "Card", label: "Card", icon: CreditCard },
    { value: "StoreCredit", label: "Store Credit", icon: Wallet },
];

function fmt(n) {
    return Number(n || 0).toFixed(2);
}

export default function ReturnModal({ open, saleId, onClose, onSuccess }) {
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [returnables, setReturnables] = useState([]);
    const [quantities, setQuantities] = useState({}); // saleItemId -> qty
    const [refundMethod, setRefundMethod] = useState("Cash");
    const [notes, setNotes] = useState("");

    const [submitting, setSubmitting] = useState(false);
    const [completed, setCompleted] = useState(null);

    const hiddenReceiptRef = useRef(null);
    const [settings, setSettings] = useState(null);

    useEffect(() => {
        if (!open || !saleId) return;
        setError("");
        setCompleted(null);
        setRefundMethod("Cash");
        setNotes("");
        setQuantities({});
        setLoading(true);

        async function load() {
            try {
                const data = await returnsService.getReturnable(saleId);
                setReturnables(data);
                // default all to 0
                const init = {};
                for (const r of data) init[r.saleItemId] = 0;
                setQuantities(init);
            } catch (err) {
                setError(
                    err?.response?.data?.message ||
                    "Could not load returnable items."
                );
            } finally {
                setLoading(false);
            }
        }
        load();
    }, [open, saleId]);

    function setQty(saleItemId, qty, max) {
        const n = Math.max(0, Math.min(qty, Number(max)));
        setQuantities((q) => ({ ...q, [saleItemId]: n }));
    }

    function setAllMax() {
        const next = {};
        for (const r of returnables) next[r.saleItemId] = Number(r.quantityReturnable);
        setQuantities(next);
    }

    function clearAll() {
        const next = {};
        for (const r of returnables) next[r.saleItemId] = 0;
        setQuantities(next);
    }

    const totals = useMemo(() => {
        let subTotal = 0;
        for (const r of returnables) {
            const q = Number(quantities[r.saleItemId] || 0);
            subTotal += q * Number(r.unitPrice);
        }
        return { subTotal };
    }, [returnables, quantities]);

    const hasAny = useMemo(
        () => Object.values(quantities).some((q) => Number(q) > 0),
        [quantities]
    );

    async function submit(e) {
        e.preventDefault();
        setError("");

        if (!hasAny) {
            setError("Select at least one item and quantity to return.");
            return;
        }

        const items = returnables
            .filter((r) => Number(quantities[r.saleItemId] || 0) > 0)
            .map((r) => ({
                saleItemId: r.saleItemId,
                quantity: Number(quantities[r.saleItemId]),
            }));

        setSubmitting(true);
        try {
            const result = await returnsService.create({
                saleId,
                refundMethod,
                notes: notes.trim() || null,
                items,
            });
            setCompleted(result);
        } catch (err) {
            setError(
                err?.response?.data?.message ||
                err?.message ||
                "Could not process the return."
            );
        } finally {
            setSubmitting(false);
        }
    }

    function handlePrint() {
        if (hiddenReceiptRef.current) {
            printHtml(hiddenReceiptRef.current.innerHTML);
        }
    }

    function handleDone() {
        onSuccess(completed);
        onClose();
    }

    if (!open) return null;

    return (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-[70] p-4 overflow-y-auto">
            <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-2xl w-full my-8 border border-slate-200 dark:border-slate-800">
                {/* Header */}
                <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
                    <div className="flex items-center gap-2">
                        <Undo2 size={18} className="text-red-600 dark:text-red-400" />
                        <h3 className="font-semibold text-slate-900 dark:text-white">
                            {completed ? "Return Complete" : "Process Return"}
                        </h3>
                    </div>
                    <button
                        type="button"
                        onClick={completed ? handleDone : onClose}
                        className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                    >
                        <X size={16} />
                    </button>
                </div>

                {completed ? (
                    /* ============ SUCCESS ============ */
                    <div className="p-6">
                        <div className="text-center mb-6">
                            <div className="w-16 h-16 mx-auto rounded-full bg-emerald-100 dark:bg-emerald-500/20 flex items-center justify-center text-emerald-600 dark:text-emerald-400 mb-3">
                                <CheckCircle2 size={32} />
                            </div>
                            <h4 className="text-lg font-bold text-slate-900 dark:text-white">
                                Return recorded
                            </h4>
                            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 font-mono">
                                {completed.returnNumber}
                            </p>
                        </div>

                        <div className="bg-slate-50 dark:bg-slate-800/50 rounded-xl p-4 space-y-1.5 mb-5">
                            <Row label="Subtotal" value={`Br ${fmt(completed.subTotal)}`} />
                            <Row label="Tax" value={`+ Br ${fmt(completed.tax)}`} />
                            <div className="border-t border-slate-200 dark:border-slate-700 pt-2 mt-2">
                                <Row label="Refund Total" value={`Br ${fmt(completed.total)}`} bold />
                            </div>
                            <Row label="Method" value={completed.refundMethod} />
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                            <button
                                type="button"
                                onClick={handlePrint}
                                className="flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                            >
                                <Printer size={14} /> Print
                            </button>
                            <button
                                type="button"
                                onClick={handleDone}
                                className="flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-semibold bg-emerald-600 hover:bg-emerald-700 text-white transition"
                            >
                                Done
                            </button>
                        </div>
                    </div>
                ) : (
                    /* ============ FORM ============ */
                    <form onSubmit={submit} className="p-6 space-y-5">
                        {loading ? (
                            <div className="flex items-center justify-center py-12 text-slate-500 dark:text-slate-400">
                                <Loader2 className="animate-spin mr-2" size={18} /> Loading items...
                            </div>
                        ) : returnables.length === 0 ? (
                            <div className="text-center py-12 text-slate-500 dark:text-slate-400 text-sm">
                                Nothing can be returned from this sale.
                            </div>
                        ) : (
                            <>
                                <div className="flex items-center justify-between">
                                    <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                                        Items to return
                                    </span>
                                    <div className="flex gap-2">
                                        <button
                                            type="button"
                                            onClick={setAllMax}
                                            className="text-xs font-medium text-emerald-600 dark:text-emerald-400 hover:underline"
                                        >
                                            Return all
                                        </button>
                                        <span className="text-slate-300 dark:text-slate-700">·</span>
                                        <button
                                            type="button"
                                            onClick={clearAll}
                                            className="text-xs font-medium text-slate-500 dark:text-slate-400 hover:underline"
                                        >
                                            Clear
                                        </button>
                                    </div>
                                </div>

                                <div className="border border-slate-200 dark:border-slate-800 rounded-lg divide-y divide-slate-200 dark:divide-slate-800">
                                    {returnables.map((r) => {
                                        const max = Number(r.quantityReturnable);
                                        const q = Number(quantities[r.saleItemId] || 0);
                                        const disabled = max <= 0;
                                        return (
                                            <div key={r.saleItemId} className={`p-3 ${disabled ? "opacity-50" : ""}`}>
                                                <div className="flex items-center justify-between gap-3 mb-2">
                                                    <div className="min-w-0 flex-1">
                                                        <div className="text-sm font-medium text-slate-900 dark:text-white truncate">
                                                            {r.productName}
                                                        </div>
                                                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                                                            Sold {Number(r.quantitySold)} ·{" "}
                                                            {Number(r.quantityAlreadyReturned) > 0 &&
                                                                `Already returned ${Number(r.quantityAlreadyReturned)} · `}
                                                            Available {max}
                                                        </div>
                                                    </div>
                                                    <div className="text-sm font-mono text-slate-600 dark:text-slate-400">
                                                        Br {fmt(r.unitPrice)}
                                                    </div>
                                                </div>

                                                {disabled ? (
                                                    <div className="text-xs text-slate-400">
                                                        Nothing left to return
                                                    </div>
                                                ) : (
                                                    <div className="flex items-center gap-2">
                                                        <input
                                                            type="range"
                                                            min="0"
                                                            max={max}
                                                            step="1"
                                                            value={q}
                                                            onChange={(e) =>
                                                                setQty(r.saleItemId, Number(e.target.value), max)
                                                            }
                                                            className="flex-1 accent-emerald-600"
                                                        />
                                                        <input
                                                            type="number"
                                                            min="0"
                                                            max={max}
                                                            value={q}
                                                            onChange={(e) =>
                                                                setQty(r.saleItemId, Number(e.target.value), max)
                                                            }
                                                            className="w-16 text-center px-2 py-1 rounded bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white font-mono text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                                                        />
                                                        <span className="text-xs text-slate-500 dark:text-slate-400 w-8">
                                                            / {max}
                                                        </span>
                                                    </div>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>

                                {/* Refund method */}
                                <div>
                                    <span className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                                        Refund method
                                    </span>
                                    <div className="grid grid-cols-3 gap-2">
                                        {REFUND_METHODS.map((m) => {
                                            const Icon = m.icon;
                                            const active = refundMethod === m.value;
                                            return (
                                                <button
                                                    key={m.value}
                                                    type="button"
                                                    onClick={() => setRefundMethod(m.value)}
                                                    className={[
                                                        "flex flex-col items-center gap-1 p-3 rounded-lg border transition text-xs font-medium",
                                                        active
                                                            ? "border-emerald-500 bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                                                            : "border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:border-slate-300 dark:hover:border-slate-700",
                                                    ].join(" ")}
                                                >
                                                    <Icon size={18} />
                                                    {m.label}
                                                </button>
                                            );
                                        })}
                                    </div>
                                    {refundMethod === "StoreCredit" && (
                                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-2">
                                            No cash is refunded. The customer receives store credit for future purchases.
                                        </p>
                                    )}
                                </div>

                                {/* Notes */}
                                <label className="block">
                                    <span className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                                        Reason / notes (optional)
                                    </span>
                                    <textarea
                                        value={notes}
                                        onChange={(e) => setNotes(e.target.value)}
                                        rows={2}
                                        className={inputCls + " resize-none"}
                                        placeholder="Reason for return, condition, etc."
                                    />
                                </label>

                                {/* Refund total */}
                                <div className="bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 rounded-xl p-4">
                                    <div className="flex justify-between items-center">
                                        <span className="text-sm font-medium text-red-800 dark:text-red-300">
                                            Refund total
                                        </span>
                                        <span className="text-2xl font-bold text-red-700 dark:text-red-400 font-mono">
                                            Br {fmt(totals.subTotal)}
                                        </span>
                                    </div>
                                    <div className="text-[11px] text-red-700/80 dark:text-red-400/80 mt-1">
                                        Tax will be calculated proportionally on the server.
                                    </div>
                                </div>

                                {error && (
                                    <div className="flex items-start gap-2 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/40 text-red-700 dark:text-red-300 text-sm rounded-lg px-3 py-2">
                                        <AlertCircle size={14} className="shrink-0 mt-0.5" />
                                        <span>{error}</span>
                                    </div>
                                )}

                                <div className="flex justify-end gap-3 pt-2">
                                    <button
                                        type="button"
                                        onClick={onClose}
                                        disabled={submitting}
                                        className="px-4 py-2 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={submitting || !hasAny}
                                        className="flex items-center gap-2 px-6 py-2.5 rounded-lg text-sm font-semibold bg-red-600 hover:bg-red-700 text-white transition disabled:opacity-40 disabled:cursor-not-allowed"
                                    >
                                        {submitting && <Loader2 className="animate-spin" size={14} />}
                                        Process Return
                                    </button>
                                </div>
                            </>
                        )}
                    </form>
                )}
            </div>

            {/* Hidden receipt-like printout for the return slip */}
            {completed && (
                <div
                    style={{
                        position: "fixed",
                        left: "-99999px",
                        top: 0,
                        pointerEvents: "none",
                    }}
                    aria-hidden="true"
                >
                    <div ref={hiddenReceiptRef} style={{ width: "300px", padding: "12px", fontFamily: 'ui-monospace, "Courier New", monospace', fontSize: "12px", background: "white", color: "black" }}>
                        <div style={{ textAlign: "center", fontWeight: 700, textTransform: "uppercase" }}>
                            Return Receipt
                        </div>
                        <div style={{ textAlign: "center", marginTop: "4px" }}>
                            {completed.returnNumber}
                        </div>
                        <div style={{ whiteSpace: "pre", marginTop: "8px" }}>------------------------------------------------</div>
                        <div style={{ display: "flex", justifyContent: "space-between" }}>
                            <span>Sale</span><span>{completed.saleNumber}</span>
                        </div>
                        <div style={{ display: "flex", justifyContent: "space-between" }}>
                            <span>Date</span><span>{new Date(completed.returnDate).toLocaleString()}</span>
                        </div>
                        <div style={{ display: "flex", justifyContent: "space-between" }}>
                            <span>Refund</span><span>{completed.refundMethod}</span>
                        </div>
                        <div style={{ whiteSpace: "pre", marginTop: "8px" }}>------------------------------------------------</div>
                        {completed.items?.map((i) => (
                            <div key={i.id} style={{ marginBottom: "2px" }}>
                                <div>{i.productName}</div>
                                <div style={{ display: "flex", justifyContent: "space-between" }}>
                                    <span>{Number(i.quantity)} × Br {fmt(i.unitPrice)}</span>
                                    <span>Br {fmt(i.total)}</span>
                                </div>
                            </div>
                        ))}
                        <div style={{ whiteSpace: "pre", marginTop: "8px" }}>------------------------------------------------</div>
                        <div style={{ display: "flex", justifyContent: "space-between" }}>
                            <span>Subtotal</span><span>Br {fmt(completed.subTotal)}</span>
                        </div>
                        <div style={{ display: "flex", justifyContent: "space-between" }}>
                            <span>Tax</span><span>Br {fmt(completed.tax)}</span>
                        </div>
                        <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 700, marginTop: "4px" }}>
                            <span>REFUND</span><span>Br {fmt(completed.total)}</span>
                        </div>
                        <div style={{ whiteSpace: "pre", marginTop: "8px" }}>------------------------------------------------</div>
                        {completed.notes && (
                            <div style={{ marginTop: "4px", fontSize: "10px" }}>Note: {completed.notes}</div>
                        )}
                        <div style={{ textAlign: "center", marginTop: "12px", fontSize: "10px", opacity: 0.7 }}>
                            Powered by POS System
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

function Row({ label, value, bold }) {
    return (
        <div className={`flex justify-between text-sm ${bold ? "font-bold text-slate-900 dark:text-white" : "text-slate-600 dark:text-slate-400"}`}>
            <span>{label}</span>
            <span className="font-mono">{value}</span>
        </div>
    );
}

const inputCls =
    "w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-300 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm";