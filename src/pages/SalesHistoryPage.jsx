import { useEffect, useState } from "react";
import { Loader2, AlertCircle, Receipt as ReceiptIcon } from "lucide-react";
import { store } from "../services/localStore"; // OFFLINE STORE

function fmt(n) { return Number(n || 0).toFixed(2); }
function fmtDate(d) { return d ? new Date(d).toLocaleString() : "—"; }

export default function SalesHistoryPage() {
    const [sales, setSales] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    async function load() {
        setLoading(true);
        setError("");
        try {
            const localSales = await store.getSales();
            setSales(localSales.map(s => ({
                id: s.id,
                saleNumber: s.receipt_number,
                saleDate: s.created_at,
                customerName: "Walk-in",
                username: "Admin",
                total: s.total,
                status: "Completed",
                paymentStatus: s.payment_method === "Credit" ? "Credit" : "Paid",
                subTotal: s.sub_total,
                tax: s.tax,
                discount: 0,
                items: [],
                payments: []
            })));
        } catch (err) {
            setError(err?.message || "Could not load sales.");
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => { load(); }, []);

    return (
        <div className="space-y-6">
            <div className="flex items-start justify-between gap-4 flex-wrap">
                <div>
                    <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Sales History</h2>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">View completed sales.</p>
                </div>
                <div className="bg-white dark:bg-slate-900 border border-slate-200 rounded-xl px-5 py-3">
                    <div className="text-[10px] uppercase font-semibold text-slate-500">Total Sales</div>
                    <div className="text-sm font-bold text-slate-900">{sales.length}</div>
                </div>
            </div>

            {error && <div className="bg-red-50 text-red-700 p-4 rounded-lg flex items-center gap-2"><AlertCircle size={16} />{error}</div>}

            <div className="bg-white dark:bg-slate-900 border border-slate-200 rounded-xl overflow-hidden">
                {loading ? (
                    <div className="p-8 flex justify-center text-slate-500"><Loader2 className="animate-spin mr-2" size={18} /> Loading...</div>
                ) : sales.length === 0 ? (
                    <div className="p-12 text-center text-slate-500">
                        <ReceiptIcon size={22} className="mx-auto mb-3 text-slate-400" />
                        No sales yet.
                    </div>
                ) : (
                    <table className="w-full text-sm">
                        <thead className="bg-slate-50 dark:bg-slate-800/50 text-xs uppercase text-slate-500">
                            <tr>
                                <th className="text-left px-4 py-3">Sale #</th>
                                <th className="text-left px-4 py-3">Date</th>
                                <th className="text-left px-4 py-3">Customer</th>
                                <th className="text-left px-4 py-3">Cashier</th>
                                <th className="text-right px-4 py-3">Total</th>
                                <th className="text-center px-4 py-3">Status</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                            {sales.map((s) => (
                                <tr key={s.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                                    <td className="px-4 py-3 font-mono text-slate-900 dark:text-white">{s.saleNumber}</td>
                                    <td className="px-4 py-3 text-slate-600 dark:text-slate-400">{fmtDate(s.saleDate)}</td>
                                    <td className="px-4 py-3 text-slate-600 dark:text-slate-400">{s.customerName}</td>
                                    <td className="px-4 py-3 text-slate-600 dark:text-slate-400">{s.username}</td>
                                    <td className="px-4 py-3 text-right font-medium text-slate-900 dark:text-white">Br {fmt(s.total)}</td>
                                    <td className="px-4 py-3 text-center">
                                        <span className="inline-block text-[10px] uppercase font-semibold px-2 py-0.5 rounded bg-emerald-100 text-emerald-700">{s.status}</span>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>
        </div>
    );
}