import { useEffect, useMemo, useRef, useState } from "react";
import {
    X, Loader2, AlertCircle, CheckCircle2, Banknote,
    CreditCard, Smartphone, Wallet, Printer, Delete,
} from "lucide-react";
import { customersService } from "../services/customersService";
import { salesService } from "../services/salesService";
import Receipt from "./Receipt";
import { printHtml } from "../utils/printReceipt";

const PAYMENT_METHODS = [
    { value: "Cash", label: "Cash", icon: Banknote },
    { value: "Card", label: "Card", icon: CreditCard },
    { value: "Mobile", label: "Mobile", icon: Smartphone },
    { value: "Credit", label: "Credit", icon: Wallet },
];

const QUICK_CASH = [50, 100, 200, 500, 1000];

function fmt(n) {
    return Number(n || 0).toFixed(2);
}

export default function CheckoutModal({
    open, cart, totals, discount, settings, onClose, onSuccess,
}) {
    const [customers, setCustomers] = useState([]);
    const [customerId, setCustomerId] = useState("");

    const [method, setMethod] = useState("Cash");
    const [amountPaid, setAmountPaid] = useState("");
    const [reference, setReference] = useState("");

    const [error, setError] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [completed, setCompleted] = useState(null);

    const amountRef = useRef(null);
    const hiddenReceiptRef = useRef(null);

    useEffect(() => {
        if (!open) return;
        setError("");
        setCompleted(null);
        setMethod("Cash");
        setAmountPaid("");
        setReference("");
        setCustomerId("");

        customersService.getAll()
            .then(setCustomers)
            .catch(() => {});
    }, [open]);

    useEffect(() => {
        if (method === "Credit") {
            setAmountPaid("0");
        } else {
            setAmountPaid(fmt(totals.total));
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [method]);

    useEffect(() => {
        if (open && method !== "Credit" && amountRef.current) {
            amountRef.current.focus();
            amountRef.current.select();
        }
    }, [open, method]);

    const change = useMemo(() => {
        const paid = Number(amountPaid) || 0;
        return paid - Number(totals.total);
    }, [amountPaid, totals.total]);

    const isCredit = method === "Credit";
    const canSubmit =
        !submitting &&
        cart.length > 0 &&
        (isCredit || Number(amountPaid) >= Number(totals.total));

    function setExact() {
        setAmountPaid(fmt(totals.total));
    }

    function addAmount(v) {
        const current = Number(amountPaid) || 0;
        setAmountPaid(fmt(current + v));
    }

    function clearAmount() {
        setAmountPaid("");
    }

    function backspace() {
        const s = String(amountPaid);
        setAmountPaid(s.length <= 1 ? "" : s.slice(0, -1));
    }

    async function submit(e) {
        e.preventDefault();
        setError("");

        const paid = Number(amountPaid) || 0;

        if (!isCredit && paid < Number(totals.total)) {
            setError(`Amount paid must be at least Br ${fmt(totals.total)}.`);
            return;
        }

        setSubmitting(true);
        try {
            const payload = {
                customerId: customerId ? Number(customerId) : null,
                discount: Number(discount) || 0,
                paymentMethod: method,
                amountPaid: paid,
                paymentReference: reference.trim() || null,
                items: cart.map((l) => ({
                    productId: l.productId,
                    quantity: l.qty,
                    unitPrice: l.unitPrice,
                    discount: 0,
                })),
            };

            const sale = await salesService.create(payload);
            setCompleted(sale);
        } catch (err) {
            setError(
                err?.response?.data?.message ||
                err?.message ||
                "Could not complete the sale."
            );
        } finally {
            setSubmitting(false);
        }
    }

    function handleDone() {
        onSuccess(completed);
        onClose();
    }

    function handlePrint() {
        if (hiddenReceiptRef.current) {
            printHtml(hiddenReceiptRef.current.innerHTML);
        }
    }

    if (!open) return null;

    return (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-[70] p-4 overflow-y-auto">
            <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-lg w-full my-8 border border-slate-200 dark:border-slate-800">
                {/* Header */}
                <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
                    <h3 className="font-semibold text-slate-900 dark:text-white">
                        {completed ? "Sale Complete" : "Checkout"}
                    </h3>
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
                                Sale recorded
                            </h4>
                            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 font-mono">
                                {completed.saleNumber}
                            </p>
                        </div>

                        <div className="bg-slate-50 dark:bg-slate-800/50 rounded-xl p-4 space-y-1.5 mb-5">
                            <Row label="Subtotal" value={`Br ${fmt(completed.subTotal)}`} />
                            <Row label="Discount" value={`- Br ${fmt(completed.discount)}`} />
                            <Row label="Tax" value={`+ Br ${fmt(completed.tax)}`} />
                            <div className="border-t border-slate-200 dark:border-slate-700 pt-2 mt-2">
                                <Row label="Total" value={`Br ${fmt(completed.total)}`} bold />
                            </div>
                            <Row
                                label="Payment"
                                value={
                                    completed.paymentStatus === "Credit"
                                        ? "Credit (unpaid)"
                                        : `${method} · Br ${fmt(amountPaid)}`
                                }
                            />
                            {!isCredit && change > 0 && (
                                <Row label="Change" value={`Br ${fmt(change)}`} />
                            )}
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

                        <button
                            type="button"
                            onClick={() =>
                                alert(
                                    "Cash drawer requires direct printer connection (not available in browser mode)."
                                )
                            }
                            className="mt-2 w-full flex items-center justify-center gap-2 py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                        >
                            <Banknote size={12} /> Open drawer
                        </button>
                    </div>
                ) : (
                    /* ============ FORM ============ */
                    <form onSubmit={submit} className="p-6 space-y-5">
                        <div className="bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 rounded-xl p-4 text-center">
                            <div className="text-xs font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                                Amount Due
                            </div>
                            <div className="text-4xl font-bold text-emerald-700 dark:text-emerald-300 font-mono mt-1">
                                Br {fmt(totals.total)}
                            </div>
                            <div className="text-[11px] text-emerald-700/80 dark:text-emerald-400/80 mt-1">
                                Subtotal {fmt(totals.subTotal)} · Tax {fmt(totals.tax)}
                                {totals.discount > 0 && ` · Disc ${fmt(totals.discount)}`}
                            </div>
                        </div>

                        <label className="block">
                            <span className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                                Customer
                            </span>
                            <select
                                value={customerId}
                                onChange={(e) => setCustomerId(e.target.value)}
                                className={inputCls}
                            >
                                <option value="">— Walk-in —</option>
                                {customers.map((c) => (
                                    <option key={c.id} value={c.id}>{c.name}</option>
                                ))}
                            </select>
                        </label>

                        <div>
                            <span className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                                Payment method
                            </span>
                            <div className="grid grid-cols-2 gap-2">
                                {PAYMENT_METHODS.map((m) => {
                                    const Icon = m.icon;
                                    const active = method === m.value;
                                    return (
                                        <button
                                            key={m.value}
                                            type="button"
                                            onClick={() => setMethod(m.value)}
                                            className={[
                                                "flex items-center gap-2 p-3 rounded-lg border text-left transition",
                                                active
                                                    ? "border-emerald-500 bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                                                    : "border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:border-slate-300 dark:hover:border-slate-700",
                                            ].join(" ")}
                                        >
                                            <Icon size={16} />
                                            <span className="text-sm font-medium">{m.label}</span>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        {!isCredit && (
                            <>
                                <div>
                                    <span className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                                        Amount received
                                    </span>
                                    <input
                                        ref={amountRef}
                                        type="number"
                                        step="0.01"
                                        min="0"
                                        value={amountPaid}
                                        onChange={(e) => setAmountPaid(e.target.value)}
                                        required
                                        className={inputCls + " text-2xl font-mono text-center py-3"}
                                    />
                                </div>

                                <div className="grid grid-cols-6 gap-1.5">
                                    <button
                                        type="button"
                                        onClick={setExact}
                                        className="col-span-2 py-2 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white transition"
                                    >
                                        Exact
                                    </button>
                                    {QUICK_CASH.slice(0, 4).map((v) => (
                                        <button
                                            key={v}
                                            type="button"
                                            onClick={() => addAmount(v)}
                                            className="py-2 rounded-lg text-xs font-semibold border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                                        >
                                            +{v}
                                        </button>
                                    ))}
                                </div>

                                <div className="grid grid-cols-2 gap-1.5">
                                    <button
                                        type="button"
                                        onClick={clearAmount}
                                        className="py-2 rounded-lg text-xs font-semibold border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                                    >
                                        Clear
                                    </button>
                                    <button
                                        type="button"
                                        onClick={backspace}
                                        className="flex items-center justify-center gap-1 py-2 rounded-lg text-xs font-semibold border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                                    >
                                        <Delete size={12} /> Back
                                    </button>
                                </div>

                                {change >= 0 ? (
                                    <div className="flex justify-between items-center bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 rounded-lg px-4 py-3">
                                        <span className="text-sm font-medium text-emerald-800 dark:text-emerald-300">
                                            Change
                                        </span>
                                        <span className="text-2xl font-bold text-emerald-700 dark:text-emerald-400 font-mono">
                                            Br {fmt(change)}
                                        </span>
                                    </div>
                                ) : (
                                    <div className="flex justify-between items-center bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 rounded-lg px-4 py-3">
                                        <span className="text-sm font-medium text-red-800 dark:text-red-300">
                                            Still owed
                                        </span>
                                        <span className="text-2xl font-bold text-red-700 dark:text-red-400 font-mono">
                                            Br {fmt(Math.abs(change))}
                                        </span>
                                    </div>
                                )}
                            </>
                        )}

                        {(method === "Card" || method === "Mobile") && (
                            <label className="block">
                                <span className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                                    Reference (optional)
                                </span>
                                <input
                                    type="text"
                                    value={reference}
                                    onChange={(e) => setReference(e.target.value)}
                                    placeholder="Last 4 digits, transaction #, phone #..."
                                    className={inputCls + " font-mono"}
                                />
                            </label>
                        )}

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
                                disabled={!canSubmit}
                                className="flex items-center gap-2 px-6 py-2.5 rounded-lg text-sm font-semibold bg-emerald-600 hover:bg-emerald-700 text-white transition disabled:opacity-40 disabled:cursor-not-allowed"
                            >
                                {submitting && <Loader2 className="animate-spin" size={14} />}
                                Complete Sale
                            </button>
                        </div>
                    </form>
                )}
            </div>

            {/* Hidden receipt for printing — never visible on screen */}
            {completed && settings && (
                <div
                    style={{
                        position: "fixed",
                        left: "-99999px",
                        top: 0,
                        pointerEvents: "none",
                    }}
                    aria-hidden="true"
                >
                    <div ref={hiddenReceiptRef}>
                        <Receipt
                            sale={completed}
                            settings={settings}
                            paperWidth={settings.receiptPaperWidth || "80mm"}
                        />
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