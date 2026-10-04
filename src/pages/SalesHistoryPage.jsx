import { useEffect, useMemo, useState } from "react";
import {
    Loader2, AlertCircle, CheckCircle2, Search, X, Receipt as ReceiptIcon,
    Printer, XCircle, User as UserIcon, Calendar, Undo2,
} from "lucide-react";
import { salesService } from "../services/salesService";
import { settingsService } from "../services/settingsService";
import { useAuth } from "../contexts/AuthContext";
import ConfirmDialog from "../components/ConfirmDialog";
import ReturnModal from "../components/ReturnModal";
import { printHtml } from "../utils/printReceipt";

const statusBadge = {
    Completed: "bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400",
    PartiallyReturned: "bg-amber-100 dark:bg-amber-500/20 text-amber-700 dark:text-amber-400",
    Returned: "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300",
    Cancelled: "bg-red-100 dark:bg-red-500/20 text-red-700 dark:text-red-400",
};

const paymentBadge = {
    Paid: "bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400",
    Credit: "bg-amber-100 dark:bg-amber-500/20 text-amber-700 dark:text-amber-400",
    Pending: "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400",
};

function fmt(n) {
    return Number(n || 0).toFixed(2);
}

function fmtDate(d) {
    if (!d) return "—";
    return new Date(d).toLocaleString(undefined, {
        year: "numeric", month: "short", day: "numeric",
        hour: "2-digit", minute: "2-digit",
    });
}

function dateOnly(d) {
    if (!d) return "";
    const x = new Date(d);
    return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`;
}

function todayStr() {
    return dateOnly(new Date());
}

function startOfWeek() {
    const d = new Date();
    const day = d.getDay();
    d.setDate(d.getDate() - day);
    return dateOnly(d);
}

function startOfMonth() {
    const d = new Date();
    d.setDate(1);
    return dateOnly(d);
}

export default function SalesHistoryPage() {
    const { hasPermission } = useAuth();

    const [sales, setSales] = useState([]);
    const [settings, setSettings] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const [search, setSearch] = useState("");
    const [filterStatus, setFilterStatus] = useState("");
    const [filterPayment, setFilterPayment] = useState("");
    const [fromDate, setFromDate] = useState("");
    const [toDate, setToDate] = useState("");

    const [detailId, setDetailId] = useState(null);
    const [detail, setDetail] = useState(null);

    const [cancelTarget, setCancelTarget] = useState(null);
    const [cancelling, setCancelling] = useState(false);

    const [returnSaleId, setReturnSaleId] = useState(null);

    const canCancel = hasPermission("Sales.Cancel");
    const canReturn = hasPermission("Sales.Return");

    async function load() {
        setLoading(true);
        setError("");
        try {
            const [list, s] = await Promise.all([
                salesService.getAll(),
                settingsService.get(),
            ]);
            setSales(list);
            setSettings(s);
        } catch (err) {
            setError(err?.response?.data?.message || "Could not load sales.");
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => { load(); }, []);

    function flash(msg) {
        setSuccess(msg);
        setTimeout(() => setSuccess(""), 3000);
    }

    async function openDetail(s) {
        setDetailId(s.id);
        setDetail(null);
        try {
            const data = await salesService.getById(s.id);
            setDetail(data);
        } catch (err) {
            setError(err?.response?.data?.message || "Could not load sale.");
        }
    }

    function closeDetail() {
        setDetailId(null);
        setDetail(null);
    }

    function handlePrint(sale) {
        const wrapper = document.createElement("div");
        wrapper.style.position = "fixed";
        wrapper.style.left = "-99999px";
        wrapper.style.top = "0";
        document.body.appendChild(wrapper);

        const html = buildReceiptHtml(sale, settings);
        wrapper.innerHTML = html;
        printHtml(wrapper.innerHTML);
        wrapper.remove();
    }

    async function confirmCancel() {
        if (!cancelTarget) return;
        setCancelling(true);
        try {
            await salesService.cancel(cancelTarget.id);
            flash(`Sale ${cancelTarget.saleNumber} cancelled.`);
            setCancelTarget(null);
            closeDetail();
            await load();
        } catch (err) {
            setError(err?.response?.data?.message || "Could not cancel sale.");
            setCancelTarget(null);
        } finally {
            setCancelling(false);
        }
    }

    function handleReturnSuccess(ret) {
        flash(`Return ${ret.returnNumber} recorded.`);
        load();
        if (detailId) {
            salesService.getById(detailId).then(setDetail).catch(() => {});
        }
    }

    function applyQuickRange(range) {
        if (range === "today") {
            setFromDate(todayStr()); setToDate(todayStr());
        } else if (range === "week") {
            setFromDate(startOfWeek()); setToDate(todayStr());
        } else if (range === "month") {
            setFromDate(startOfMonth()); setToDate(todayStr());
        } else if (range === "clear") {
            setFromDate(""); setToDate("");
        }
    }

    const filtered = useMemo(() => {
        const q = search.toLowerCase().trim();
        return sales.filter((s) => {
            if (q) {
                const hay = `${s.saleNumber} ${s.customerName || ""} ${s.username}`.toLowerCase();
                if (!hay.includes(q)) return false;
            }
            if (filterStatus && s.status !== filterStatus) return false;
            if (filterPayment && s.paymentStatus !== filterPayment) return false;
            if (fromDate) {
                const d = dateOnly(s.saleDate);
                if (d < fromDate) return false;
            }
            if (toDate) {
                const d = dateOnly(s.saleDate);
                if (d > toDate) return false;
            }
            return true;
        });
    }, [sales, search, filterStatus, filterPayment, fromDate, toDate]);

    const stats = useMemo(() => {
        const valid = filtered.filter((s) => s.status !== "Cancelled");
        const total = valid.reduce((sum, s) => sum + Number(s.total), 0);
        return { count: valid.length, total };
    }, [filtered]);

    const hasFilters = search || filterStatus || filterPayment || fromDate || toDate;

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-start justify-between gap-4 flex-wrap">
                <div>
                    <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
                        Sales History
                    </h2>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                        View and manage completed sales.
                    </p>
                </div>
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-5 py-3">
                    <div className="text-[10px] uppercase font-semibold text-slate-500 dark:text-slate-400">
                        Shown
                    </div>
                    <div className="text-sm font-bold text-slate-900 dark:text-white">
                        {stats.count} sales · Br {fmt(stats.total)}
                    </div>
                </div>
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

            {/* Filters */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3">
                <div className="flex flex-wrap gap-3 items-center">
                    <div className="relative flex-1 min-w-[200px]">
                        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search by sale #, customer, or cashier..."
                            className="w-full pl-9 pr-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white placeholder-slate-400 border border-slate-300 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm"
                        />
                    </div>

                    <select
                        value={filterStatus}
                        onChange={(e) => setFilterStatus(e.target.value)}
                        className={selectCls}
                    >
                        <option value="">All status</option>
                        <option value="Completed">Completed</option>
                        <option value="PartiallyReturned">Partially Returned</option>
                        <option value="Returned">Returned</option>
                        <option value="Cancelled">Cancelled</option>
                    </select>

                    <select
                        value={filterPayment}
                        onChange={(e) => setFilterPayment(e.target.value)}
                        className={selectCls}
                    >
                        <option value="">All payment</option>
                        <option value="Paid">Paid</option>
                        <option value="Credit">Credit</option>
                        <option value="Pending">Pending</option>
                    </select>
                </div>

                <div className="flex flex-wrap gap-2 items-center">
                    <Calendar size={14} className="text-slate-400" />
                    <input
                        type="date"
                        value={fromDate}
                        onChange={(e) => setFromDate(e.target.value)}
                        className={dateCls}
                    />
                    <span className="text-slate-400 text-xs">to</span>
                    <input
                        type="date"
                        value={toDate}
                        onChange={(e) => setToDate(e.target.value)}
                        className={dateCls}
                    />

                    <div className="flex gap-1 ml-2">
                        <QuickBtn label="Today" onClick={() => applyQuickRange("today")} />
                        <QuickBtn label="Week" onClick={() => applyQuickRange("week")} />
                        <QuickBtn label="Month" onClick={() => applyQuickRange("month")} />
                    </div>

                    {hasFilters && (
                        <button
                            onClick={() => {
                                setSearch("");
                                setFilterStatus("");
                                setFilterPayment("");
                                setFromDate("");
                                setToDate("");
                            }}
                            className="text-sm text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 px-2 ml-auto"
                        >
                            Clear filters
                        </button>
                    )}
                </div>
            </div>

            {/* Table */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                {loading ? (
                    <div className="p-8 flex items-center justify-center text-slate-500 dark:text-slate-400">
                        <Loader2 className="animate-spin mr-2" size={18} /> Loading...
                    </div>
                ) : filtered.length === 0 ? (
                    <div className="p-12 text-center">
                        <div className="w-12 h-12 mx-auto rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400 mb-3">
                            <ReceiptIcon size={22} />
                        </div>
                        <p className="text-sm text-slate-500 dark:text-slate-400">
                            {hasFilters ? "No sales match your filters." : "No sales yet."}
                        </p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead className="bg-slate-50 dark:bg-slate-800/50 text-xs uppercase text-slate-500 dark:text-slate-400">
                                <tr>
                                    <th className="text-left px-4 py-3 font-medium">Sale #</th>
                                    <th className="text-left px-4 py-3 font-medium">Date</th>
                                    <th className="text-left px-4 py-3 font-medium">Customer</th>
                                    <th className="text-left px-4 py-3 font-medium">Cashier</th>
                                    <th className="text-right px-4 py-3 font-medium">Total</th>
                                    <th className="text-center px-4 py-3 font-medium">Status</th>
                                    <th className="text-center px-4 py-3 font-medium">Payment</th>
                                    <th className="text-right px-4 py-3 font-medium">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                                {filtered.map((s) => (
                                    <tr
                                        key={s.id}
                                        className="hover:bg-slate-50 dark:hover:bg-slate-800/40 cursor-pointer"
                                        onClick={() => openDetail(s)}
                                    >
                                        <td className="px-4 py-3 font-mono text-slate-900 dark:text-white">
                                            {s.saleNumber}
                                        </td>
                                        <td className="px-4 py-3 text-slate-600 dark:text-slate-400">
                                            {fmtDate(s.saleDate)}
                                        </td>
                                        <td className="px-4 py-3 text-slate-600 dark:text-slate-400">
                                            {s.customerName || "Walk-in"}
                                        </td>
                                        <td className="px-4 py-3 text-slate-600 dark:text-slate-400">
                                            {s.username}
                                        </td>
                                        <td className="px-4 py-3 text-right font-medium text-slate-900 dark:text-white">
                                            Br {fmt(s.total)}
                                        </td>
                                        <td className="px-4 py-3 text-center">
                                            <span className={`inline-block text-[10px] uppercase font-semibold px-2 py-0.5 rounded ${statusBadge[s.status] || statusBadge.Completed}`}>
                                                {s.status}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3 text-center">
                                            <span className={`inline-block text-[10px] uppercase font-semibold px-2 py-0.5 rounded ${paymentBadge[s.paymentStatus] || paymentBadge.Pending}`}>
                                                {s.paymentStatus}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3 text-right" onClick={(e) => e.stopPropagation()}>
                                            <div className="flex justify-end gap-1">
                                                <button
                                                    onClick={() => handlePrint(s)}
                                                    className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                                                    title="Reprint receipt"
                                                >
                                                    <Printer size={15} />
                                                </button>
                                                {canReturn && (s.status === "Completed" || s.status === "PartiallyReturned") && (
                                                    <button
                                                        onClick={() => setReturnSaleId(s.id)}
                                                        className="w-8 h-8 rounded-lg flex items-center justify-center text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-500/10 transition"
                                                        title="Process return"
                                                    >
                                                        <Undo2 size={15} />
                                                    </button>
                                                )}
                                                {canCancel && s.status === "Completed" && (
                                                    <button
                                                        onClick={() => setCancelTarget(s)}
                                                        className="w-8 h-8 rounded-lg flex items-center justify-center text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 transition"
                                                        title="Cancel sale"
                                                    >
                                                        <XCircle size={15} />
                                                    </button>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* Detail drawer */}
            {detailId && (
                <div className="fixed inset-0 z-50 flex justify-end">
                    <div className="absolute inset-0 bg-black/50" onClick={closeDetail} />
                    <div className="relative w-full max-w-2xl h-full bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 shadow-2xl overflow-y-auto">
                        <div className="sticky top-0 bg-white/95 dark:bg-slate-900/95 backdrop-blur border-b border-slate-200 dark:border-slate-800 px-6 py-4 flex items-center justify-between z-10">
                            <div>
                                <h3 className="font-semibold text-slate-900 dark:text-white font-mono">
                                    {detail?.saleNumber || "..."}
                                </h3>
                                {detail && (
                                    <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                        {fmtDate(detail.saleDate)}
                                    </div>
                                )}
                            </div>
                            <button
                                onClick={closeDetail}
                                className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                            >
                                <X size={16} />
                            </button>
                        </div>

                        {!detail ? (
                            <div className="p-8 flex items-center justify-center text-slate-500 dark:text-slate-400">
                                <Loader2 className="animate-spin mr-2" size={18} /> Loading...
                            </div>
                        ) : (
                            <div className="p-6 space-y-5">
                                <div className="flex items-center justify-between flex-wrap gap-2">
                                    <div className="flex gap-2">
                                        <span className={`inline-block text-[10px] uppercase font-semibold px-2.5 py-1 rounded ${statusBadge[detail.status]}`}>
                                            {detail.status}
                                        </span>
                                        <span className={`inline-block text-[10px] uppercase font-semibold px-2.5 py-1 rounded ${paymentBadge[detail.paymentStatus]}`}>
                                            {detail.paymentStatus}
                                        </span>
                                    </div>
                                    <div className="flex gap-2 flex-wrap">
                                        <button
                                            onClick={() => handlePrint(detail)}
                                            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                                        >
                                            <Printer size={12} /> Reprint
                                        </button>
                                        {canReturn && (detail.status === "Completed" || detail.status === "PartiallyReturned") && (
                                            <button
                                                onClick={() => setReturnSaleId(detail.id)}
                                                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-amber-200 dark:border-amber-500/30 text-amber-700 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-500/10 transition"
                                            >
                                                <Undo2 size={12} /> Process Return
                                            </button>
                                        )}
                                        {canCancel && detail.status === "Completed" && (
                                            <button
                                                onClick={() => setCancelTarget(detail)}
                                                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-red-200 dark:border-red-500/30 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10 transition"
                                            >
                                                <XCircle size={12} /> Cancel sale
                                            </button>
                                        )}
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-3">
                                    <InfoBox icon={UserIcon} label="Customer" value={detail.customerName || "Walk-in"} />
                                    <InfoBox icon={UserIcon} label="Cashier" value={detail.username} />
                                </div>

                                <div>
                                    <div className="text-xs font-semibold uppercase text-slate-500 dark:text-slate-400 mb-2">
                                        Items ({detail.items.length})
                                    </div>
                                    <div className="border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
                                        <table className="w-full text-sm">
                                            <thead className="bg-slate-50 dark:bg-slate-800/50 text-xs text-slate-500 dark:text-slate-400">
                                                <tr>
                                                    <th className="text-left px-3 py-2 font-medium">Product</th>
                                                    <th className="text-right px-3 py-2 font-medium">Qty</th>
                                                    <th className="text-right px-3 py-2 font-medium">Price</th>
                                                    <th className="text-right px-3 py-2 font-medium">Total</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                                                {detail.items.map((i) => (
                                                    <tr key={i.id}>
                                                        <td className="px-3 py-2">
                                                            <div className="text-slate-900 dark:text-white">{i.productName}</div>
                                                            {i.sku && <div className="text-xs font-mono text-slate-500">{i.sku}</div>}
                                                        </td>
                                                        <td className="px-3 py-2 text-right text-slate-700 dark:text-slate-300">
                                                            {Number(i.quantity)} {i.unitSymbol}
                                                        </td>
                                                        <td className="px-3 py-2 text-right text-slate-500 dark:text-slate-400">
                                                            Br {fmt(i.unitPrice)}
                                                        </td>
                                                        <td className="px-3 py-2 text-right font-medium text-slate-900 dark:text-white">
                                                            Br {fmt(i.total)}
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>

                                <div className="bg-slate-50 dark:bg-slate-800/50 rounded-xl p-4 space-y-1">
                                    <Row label="Subtotal" value={`Br ${fmt(detail.subTotal)}`} />
                                    <Row label="Discount" value={`- Br ${fmt(detail.discount)}`} />
                                    <Row label="Tax" value={`+ Br ${fmt(detail.tax)}`} />
                                    <div className="border-t border-slate-200 dark:border-slate-700 mt-2 pt-2">
                                        <Row label="Total" value={`Br ${fmt(detail.total)}`} bold />
                                    </div>
                                </div>

                                {detail.payments?.length > 0 && (
                                    <div>
                                        <div className="text-xs font-semibold uppercase text-slate-500 dark:text-slate-400 mb-2">
                                            Payments
                                        </div>
                                        <div className="border border-slate-200 dark:border-slate-800 rounded-lg divide-y divide-slate-200 dark:divide-slate-800">
                                            {detail.payments.map((p) => (
                                                <div key={p.id} className="flex justify-between px-3 py-2 text-sm">
                                                    <div>
                                                        <div className="text-slate-900 dark:text-white">{p.paymentMethod}</div>
                                                        {p.reference && (
                                                            <div className="text-xs font-mono text-slate-500">{p.reference}</div>
                                                        )}
                                                    </div>
                                                    <div className={`font-mono ${Number(p.amount) < 0 ? "text-red-600 dark:text-red-400" : "text-slate-900 dark:text-white"}`}>
                                                        Br {fmt(p.amount)}
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            )}

            <ConfirmDialog
                open={!!cancelTarget}
                title="Cancel sale?"
                message={
                    cancelTarget
                        ? `Cancel ${cancelTarget.saleNumber}? Stock will be returned to inventory. This cannot be undone.`
                        : ""
                }
                confirmLabel="Cancel Sale"
                loading={cancelling}
                onCancel={() => setCancelTarget(null)}
                onConfirm={confirmCancel}
            />

            <ReturnModal
                open={!!returnSaleId}
                saleId={returnSaleId}
                onClose={() => setReturnSaleId(null)}
                onSuccess={handleReturnSuccess}
            />
        </div>
    );
}

/* ============== helpers ============== */

const selectCls =
    "px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-300 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm";

const dateCls =
    "px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-300 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm";

function QuickBtn({ label, onClick }) {
    return (
        <button
            type="button"
            onClick={onClick}
            className="px-2.5 py-1 rounded-lg text-xs font-medium border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
        >
            {label}
        </button>
    );
}

function InfoBox({ icon: Icon, label, value }) {
    return (
        <div className="bg-slate-50 dark:bg-slate-800/50 rounded-lg p-3">
            <div className="flex items-center gap-1.5 text-[10px] uppercase font-semibold text-slate-500 dark:text-slate-400">
                <Icon size={10} /> {label}
            </div>
            <div className="text-sm text-slate-900 dark:text-white mt-0.5 truncate">
                {value}
            </div>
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

/**
 * Builds a plain HTML version of the receipt for reprinting.
 */
function buildReceiptHtml(sale, settings) {
    if (!sale || !settings) return "";

    const is58 = settings.receiptPaperWidth === "58mm";
    const width = is58 ? "220px" : "300px";
    const fontSize = is58 ? "10px" : "12px";
    const symbol = settings.currencySymbol || "Br";
    const before = settings.currencyPosition !== "after";

    const money = (n) => {
        const v = Number(n || 0).toFixed(settings.decimalPlaces ?? 2);
        return before ? `${symbol} ${v}` : `${v} ${symbol}`;
    };
    const fmtDate = (d) =>
        d ? new Date(d).toLocaleString(undefined, { year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }) : "";
    const sep = "------------------------------------------------";

    const rows = (arr) =>
        arr
            .map(
                (r) =>
                    `<div style="display:flex;justify-content:space-between;gap:4px;"><span>${r[0]}</span><span>${r[1]}</span></div>`
            )
            .join("");

    let html = `<div style="width:${width};background:white;color:black;font-family:ui-monospace,'Courier New',monospace;font-size:${fontSize};line-height:1.35;padding:12px;">`;

    html += `<div style="text-align:center;">
        <div style="font-weight:700;font-size:${is58 ? "13px" : "15px"};text-transform:uppercase;">${settings.companyName || ""}</div>
        ${settings.address ? `<div>${settings.address}</div>` : ""}
        ${settings.phoneNumber ? `<div>Tel: ${settings.phoneNumber}</div>` : ""}
        ${settings.tin ? `<div>TIN: ${settings.tin}</div>` : ""}
    </div>`;

    html += `<div style="white-space:pre;">${sep}</div>`;
    html += rows([
        ["Receipt", `<strong>${sale.saleNumber}</strong>`],
        ["Date", fmtDate(sale.saleDate)],
        ["Cashier", sale.username],
    ]);
    if (sale.customerName) html += rows([["Customer", sale.customerName]]);

    html += `<div style="white-space:pre;">${sep}</div>`;
    html += `<div style="display:flex;justify-content:space-between;font-weight:700;"><span>Item</span><span>Amount</span></div>`;
    html += `<div style="white-space:pre;">${sep}</div>`;

    for (const it of sale.items || []) {
        html += `<div style="margin-bottom:2px;">
            <div style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${it.productName}</div>
            <div style="display:flex;justify-content:space-between;">
                <span>${Number(it.quantity)} × ${money(it.unitPrice)}</span>
                <span>${money(it.total)}</span>
            </div>
        </div>`;
    }

    html += `<div style="white-space:pre;">${sep}</div>`;
    html += rows([["Subtotal", money(sale.subTotal)]]);
    if (Number(sale.discount) > 0) html += rows([["Discount", "-" + money(sale.discount)]]);
    if (settings.taxEnabled) html += rows([[settings.taxName || "Tax", money(sale.tax)]]);

    html += `<div style="white-space:pre;">${sep}</div>`;
    html += `<div style="display:flex;justify-content:space-between;font-weight:700;font-size:${is58 ? "13px" : "15px"};"><span>TOTAL</span><span>${money(sale.total)}</span></div>`;
    html += `<div style="white-space:pre;">${sep}</div>`;

    if (sale.payments?.length > 0) {
        for (const p of sale.payments) {
            html += rows([[p.paymentMethod, money(p.amount)]]);
        }
    } else {
        html += rows([["Payment", sale.paymentStatus]]);
    }

    html += `<div style="white-space:pre;">${sep}</div>`;
    html += `<div style="text-align:center;margin-top:8px;">${(settings.receiptFooter || "Thank you for your business!").replace(/\n/g, "<br/>")}</div>`;
    html += `<div style="text-align:center;margin-top:12px;font-size:10px;opacity:0.7;">Powered by POS System</div>`;

    html += `</div>`;
    return html;
}