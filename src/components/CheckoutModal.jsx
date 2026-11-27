import { useEffect, useMemo, useRef, useState } from "react";
import {
    X, Loader2, AlertCircle, CheckCircle2, Banknote,
    CreditCard, Smartphone, Wallet, Printer, Delete,
} from "lucide-react";
import { store } from "../services/localStore"; // OFFLINE STORE
import Receipt from "./Receipt";
import { printHtml } from "../utils/printReceipt";

const PAYMENT_METHODS = [
    { value: "Cash", label: "Cash", icon: Banknote },
    { value: "Card", label: "Card", icon: CreditCard },
    { value: "Mobile", label: "Mobile", icon: Smartphone },
    { value: "Credit", label: "Credit", icon: Wallet },
];
const QUICK_CASH = [50, 100, 200, 500, 1000];

function fmt(n) { return Number(n || 0).toFixed(2); }

export default function CheckoutModal({ open, cart, totals, discount, settings, onClose, onSuccess }) {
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
        setError(""); setCompleted(null); setMethod("Cash"); setAmountPaid(""); setReference("");
    }, [open]);

    useEffect(() => {
        setAmountPaid(method === "Credit" ? "0" : fmt(totals.total));
    }, [method, totals.total]);

    const change = useMemo(() => (Number(amountPaid) || 0) - Number(totals.total), [amountPaid, totals.total]);
    const isCredit = method === "Credit";
    const canSubmit = !submitting && cart.length > 0 && (isCredit || Number(amountPaid) >= Number(totals.total));

    async function submit(e) {
        e.preventDefault();
        setError("");
        const paid = Number(amountPaid) || 0;
        if (!isCredit && paid < Number(totals.total)) return setError(`Amount paid must be at least Br ${fmt(totals.total)}.`);

        setSubmitting(true);
        try {
            const receiptNumber = await store.checkout(cart, method, totals);
            setCompleted({
                saleNumber: receiptNumber,
                subTotal: totals.subTotal,
                discount: totals.discount,
                tax: totals.tax,
                total: totals.total,
                paymentStatus: isCredit ? "Credit" : "Paid",
                username: "Admin",
                customerName: null,
                items: cart.map(c => ({ id: c.productId, productName: c.name, quantity: c.qty, unitPrice: c.unitPrice, total: c.qty * c.unitPrice })),
                payments: [{ id: 1, paymentMethod: method, amount: paid, reference: reference }]
            });
        } catch (err) {
            setError(err?.message || "Could not complete the sale offline.");
        } finally {
            setSubmitting(false);
        }
    }

    if (!open) return null;

    return (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-[70] p-4 overflow-y-auto">
            <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-lg w-full my-8 border border-slate-200 dark:border-slate-800">
                <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
                    <h3 className="font-semibold text-slate-900 dark:text-white">{completed ? "Sale Complete" : "Checkout"}</h3>
                    <button type="button" onClick={completed ? () => { onSuccess(completed); onClose(); } : onClose} className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition"><X size={16} /></button>
                </div>

                {completed ? (
                    <div className="p-6">
                        <div className="text-center mb-6">
                            <div className="w-16 h-16 mx-auto rounded-full bg-emerald-100 flex items-center justify-center text-emerald-600 mb-3"><CheckCircle2 size={32} /></div>
                            <h4 className="text-lg font-bold text-slate-900 dark:text-white">Sale recorded</h4>
                            <p className="text-sm text-slate-500 font-mono mt-1">{completed.saleNumber}</p>
                        </div>
                        <div className="bg-slate-50 dark:bg-slate-800/50 rounded-xl p-4 space-y-1.5 mb-5">
                            <Row label="Subtotal" value={`Br ${fmt(completed.subTotal)}`} />
                            <Row label="Total" value={`Br ${fmt(completed.total)}`} bold />
                            <Row label="Payment" value={isCredit ? "Credit" : `${method} · Br ${fmt(amountPaid)}`} />
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                            <button type="button" onClick={() => printHtml(hiddenReceiptRef.current.innerHTML)} className="flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-medium border border-slate-200 text-slate-700 hover:bg-slate-100 transition"><Printer size={14} /> Print</button>
                            <button type="button" onClick={() => { onSuccess(completed); onClose(); }} className="flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-semibold bg-emerald-600 text-white hover:bg-emerald-700 transition">Done</button>
                        </div>
                    </div>
                ) : (
                    <form onSubmit={submit} className="p-6 space-y-5">
                        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 text-center">
                            <div className="text-xs font-semibold uppercase tracking-wider text-emerald-700">Amount Due</div>
                            <div className="text-4xl font-bold text-emerald-700 font-mono mt-1">Br {fmt(totals.total)}</div>
                        </div>
                        <div>
                            <span className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Payment method</span>
                            <div className="grid grid-cols-2 gap-2">
                                {PAYMENT_METHODS.map((m) => {
                                    const Icon = m.icon; const active = method === m.value;
                                    return (
                                        <button key={m.value} type="button" onClick={() => setMethod(m.value)} className={`flex items-center gap-2 p-3 rounded-lg border text-left transition ${active ? "border-emerald-500 bg-emerald-50 text-emerald-700" : "border-slate-200 text-slate-600 hover:border-slate-300"}`}>
                                            <Icon size={16} /><span className="text-sm font-medium">{m.label}</span>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                        {!isCredit && (
                            <>
                                <div>
                                    <span className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Amount received</span>
                                    <input ref={amountRef} type="number" step="0.01" value={amountPaid} onChange={(e) => setAmountPaid(e.target.value)} required className="w-full px-3 py-2 rounded-lg bg-slate-50 text-slate-900 border border-slate-300 focus:ring-2 focus:ring-emerald-500 text-2xl font-mono text-center py-3" />
                                </div>
                                <div className="grid grid-cols-6 gap-1.5">
                                    <button type="button" onClick={() => setAmountPaid(fmt(totals.total))} className="col-span-2 py-2 rounded-lg text-xs font-semibold bg-emerald-600 text-white">Exact</button>
                                    {QUICK_CASH.slice(0, 4).map((v) => (
                                        <button key={v} type="button" onClick={() => setAmountPaid(fmt((Number(amountPaid) || 0) + v))} className="py-2 rounded-lg text-xs font-semibold border border-slate-300 text-slate-700">+{v}</button>
                                    ))}
                                </div>
                                <div className={`flex justify-between items-center border rounded-lg px-4 py-3 ${change >= 0 ? "bg-emerald-50 border-emerald-200 text-emerald-800" : "bg-red-50 border-red-200 text-red-800"}`}>
                                    <span className="text-sm font-medium">{change >= 0 ? "Change" : "Still owed"}</span>
                                    <span className="text-2xl font-bold font-mono">Br {fmt(Math.abs(change))}</span>
                                </div>
                            </>
                        )}
                        {error && <div className="text-red-600 text-sm bg-red-50 p-2 rounded">{error}</div>}
                        <div className="flex justify-end gap-3 pt-2">
                            <button type="button" onClick={onClose} disabled={submitting} className="px-4 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-100 transition">Cancel</button>
                            <button type="submit" disabled={!canSubmit} className="flex items-center gap-2 px-6 py-2.5 rounded-lg text-sm font-semibold bg-emerald-600 text-white hover:bg-emerald-700 transition disabled:opacity-50">
                                {submitting && <Loader2 className="animate-spin" size={14} />} Complete Sale
                            </button>
                        </div>
                    </form>
                )}
            </div>
            {completed && settings && (
                <div style={{ position: "fixed", left: "-99999px", top: 0 }} aria-hidden="true">
                    <div ref={hiddenReceiptRef}><Receipt sale={completed} settings={settings} paperWidth="80mm" /></div>
                </div>
            )}
        </div>
    );
}

function Row({ label, value, bold }) {
    return (
        <div className={`flex justify-between text-sm ${bold ? "font-bold text-slate-900 dark:text-white" : "text-slate-600 dark:text-slate-400"}`}>
            <span>{label}</span><span className="font-mono">{value}</span>
        </div>
    );
}