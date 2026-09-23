import { useEffect, useMemo, useState } from "react";
import {
    Plus, Minus, Loader2, AlertCircle, CheckCircle2,
    Boxes, X, Search, History, Package, RefreshCw,
    AlertTriangle, CalendarClock, TrendingDown,
} from "lucide-react";
import { inventoryService } from "../services/inventoryService";

/* ---------- helpers ---------- */

function fmtQty(value) {
    if (value == null) return "0";
    const n = Number(value);
    return Number.isInteger(n) ? String(n) : n.toFixed(3).replace(/\.?0+$/, "");
}

function fmtDate(d) {
    if (!d) return "—";
    return new Date(d).toLocaleDateString(undefined, {
        year: "numeric",
        month: "short",
        day: "numeric",
    });
}

const stockBadge = {
    ok: "bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400",
    low: "bg-amber-100 dark:bg-amber-500/20 text-amber-700 dark:text-amber-400",
    out: "bg-red-100 dark:bg-red-500/20 text-red-700 dark:text-red-400",
};

const stockLabel = { ok: "OK", low: "Low", out: "Out" };

const expiryDot = {
    none: "bg-slate-300 dark:bg-slate-600",
    ok: "bg-emerald-500",
    warning: "bg-amber-500",
    critical: "bg-orange-500",
    expired: "bg-red-500",
};

const expiryText = {
    none: "text-slate-500 dark:text-slate-400",
    ok: "text-emerald-600 dark:text-emerald-400",
    warning: "text-amber-600 dark:text-amber-400",
    critical: "text-orange-600 dark:text-orange-400",
    expired: "text-red-600 dark:text-red-400",
};

const expiryLabel = {
    none: "No expiry",
    ok: "OK",
    warning: "Expiring soon",
    critical: "Critical",
    expired: "Expired",
};

/* ---------- main page ---------- */

export default function InventoryPage() {
    const [items, setItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const [search, setSearch] = useState("");
    const [filterStock, setFilterStock] = useState(""); // "" | "low" | "out"
    const [filterExpiry, setFilterExpiry] = useState(""); // "" | "expiring" | "expired"

    // adjust modal
    const [adjustTarget, setAdjustTarget] = useState(null);
    const [adjustForm, setAdjustForm] = useState({
        type: "Received",
        quantity: "",
        expiryDate: "",
        referenceNumber: "",
        notes: "",
    });
    const [adjustError, setAdjustError] = useState("");
    const [adjustSaving, setAdjustSaving] = useState(false);

    // detail drawer
    const [detailProductId, setDetailProductId] = useState(null);
    const [detail, setDetail] = useState(null);
    const [detailLoading, setDetailLoading] = useState(false);
    const [reorderForm, setReorderForm] = useState({ reorderLevel: 0, expiryAlertDays: 7 });
    const [reorderSaving, setReorderSaving] = useState(false);

    async function load() {
        setLoading(true);
        setError("");
        try {
            const data = await inventoryService.getAll();
            setItems(data);
        } catch (err) {
            setError(err?.response?.data?.message || "Could not load inventory.");
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => { load(); }, []);

    function flash(msg) {
        setSuccess(msg);
        setTimeout(() => setSuccess(""), 3000);
    }

    /* ---------- adjust modal ---------- */

    function openAdjust(item) {
        setAdjustTarget(item);
        setAdjustForm({
            type: "Received",
            quantity: "",
            expiryDate: "",
            referenceNumber: "",
            notes: "",
        });
        setAdjustError("");
    }

    async function saveAdjust(e) {
        e.preventDefault();
        setAdjustError("");
        const qty = Number(adjustForm.quantity);
        if (!qty || qty <= 0) {
            setAdjustError("Quantity must be greater than 0.");
            return;
        }

        setAdjustSaving(true);
        try {
            const payload = {
                type: adjustForm.type,
                quantity: qty,
                expiryDate:
                    adjustForm.type === "Received" && adjustForm.expiryDate
                        ? new Date(adjustForm.expiryDate).toISOString()
                        : null,
                referenceNumber: adjustForm.referenceNumber.trim() || null,
                notes: adjustForm.notes.trim() || null,
            };
            await inventoryService.adjust(adjustTarget.productId, payload);
            setAdjustTarget(null);
            flash("Inventory adjusted.");
            await load();
            if (detailProductId === adjustTarget.productId) {
                await loadDetail(adjustTarget.productId);
            }
        } catch (err) {
            setAdjustError(
                err?.response?.data?.message ||
                err?.message ||
                "Could not adjust inventory."
            );
        } finally {
            setAdjustSaving(false);
        }
    }

    /* ---------- detail drawer ---------- */

    async function loadDetail(productId) {
        setDetailLoading(true);
        try {
            const data = await inventoryService.getDetail(productId);
            setDetail(data);
            setReorderForm({
                reorderLevel: data.summary.reorderLevel,
                expiryAlertDays: data.summary.expiryAlertDays,
            });
        } catch (err) {
            setError(err?.response?.data?.message || "Could not load details.");
        } finally {
            setDetailLoading(false);
        }
    }

    async function openDetail(item) {
        setDetailProductId(item.productId);
        setDetail(null);
        await loadDetail(item.productId);
    }

    function closeDetail() {
        setDetailProductId(null);
        setDetail(null);
    }

    async function saveReorder(e) {
        e.preventDefault();
        setReorderSaving(true);
        try {
            await inventoryService.setReorder(detailProductId, {
                reorderLevel: Number(reorderForm.reorderLevel) || 0,
                expiryAlertDays: Number(reorderForm.expiryAlertDays) || 7,
            });
            flash("Reorder settings saved.");
            await load();
            await loadDetail(detailProductId);
        } catch (err) {
            setError(err?.response?.data?.message || "Could not save reorder settings.");
        } finally {
            setReorderSaving(false);
        }
    }

    /* ---------- filters ---------- */

    const filtered = useMemo(() => {
        const q = search.toLowerCase().trim();
        return items.filter((i) => {
            if (q) {
                const hay = `${i.productName} ${i.sku || ""} ${i.category}`.toLowerCase();
                if (!hay.includes(q)) return false;
            }
            if (filterStock === "low" && i.stockStatus !== "low") return false;
            if (filterStock === "out" && i.stockStatus !== "out") return false;
            if (filterExpiry === "expiring") {
                if (i.expiryStatus !== "warning" && i.expiryStatus !== "critical") return false;
            }
            if (filterExpiry === "expired") {
                if (i.expiryStatus !== "expired") return false;
            }
            return true;
        });
    }, [items, search, filterStock, filterExpiry]);

    /* ---------- summary ---------- */

    const summary = useMemo(() => {
        const total = items.length;
        const low = items.filter((i) => i.stockStatus === "low").length;
        const out = items.filter((i) => i.stockStatus === "out").length;
        const expiring = items.filter(
            (i) => i.expiryStatus === "critical" || i.expiryStatus === "warning"
        ).length;
        const expired = items.filter((i) => i.expiryStatus === "expired").length;
        return { total, low, out, expiring, expired };
    }, [items]);

    const hasAlert = summary.expiring > 0 || summary.expired > 0;

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-start justify-between gap-4 flex-wrap">
                <div>
                    <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
                        Inventory
                    </h2>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                        Track stock levels, batches, and expiry dates.
                    </p>
                </div>
                <button
                    onClick={load}
                    disabled={loading}
                    className="flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 text-sm transition"
                >
                    <RefreshCw size={14} className={loading ? "animate-spin" : ""} /> Refresh
                </button>
            </div>

            {/* Banners */}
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

            {/* Expiry alert banner */}
            {hasAlert && (
                <div className="flex items-start gap-3 bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 rounded-xl px-4 py-3">
                    <AlertTriangle size={18} className="shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
                    <div className="flex-1">
                        <div className="text-sm font-medium text-amber-900 dark:text-amber-200">
                            {summary.expired + summary.expiring} product{summary.expired + summary.expiring === 1 ? "" : "s"} need attention
                        </div>
                        <div className="text-xs text-amber-700 dark:text-amber-300 mt-0.5">
                            {summary.expired > 0 && <>{summary.expired} expired · </>}
                            {summary.expiring > 0 && <>{summary.expiring} expiring soon</>}
                        </div>
                    </div>
                    <button
                        onClick={() => { setFilterExpiry("expiring"); setFilterStock(""); }}
                        className="text-xs font-medium text-amber-700 dark:text-amber-300 hover:underline"
                    >
                        View
                    </button>
                </div>
            )}

            {/* Summary cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <SummaryCard icon={Package} label="Total SKUs" value={summary.total} color="text-slate-700 dark:text-slate-300" />
                <SummaryCard icon={TrendingDown} label="Low stock" value={summary.low} color="text-amber-600 dark:text-amber-400" />
                <SummaryCard icon={AlertTriangle} label="Out of stock" value={summary.out} color="text-red-600 dark:text-red-400" />
                <SummaryCard icon={CalendarClock} label="Expiring" value={summary.expiring + summary.expired} color="text-orange-600 dark:text-orange-400" />
            </div>

            {/* Filters */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-wrap gap-3 items-center">
                <div className="relative flex-1 min-w-[200px]">
                    <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                        type="text"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search by product, SKU, category..."
                        className="w-full pl-9 pr-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white placeholder-slate-400 border border-slate-300 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm"
                    />
                </div>

                <select
                    value={filterStock}
                    onChange={(e) => { setFilterStock(e.target.value); setFilterExpiry(""); }}
                    className={selectCls}
                >
                    <option value="">All stock</option>
                    <option value="low">Low stock only</option>
                    <option value="out">Out of stock</option>
                </select>

                <select
                    value={filterExpiry}
                    onChange={(e) => { setFilterExpiry(e.target.value); setFilterStock(""); }}
                    className={selectCls}
                >
                    <option value="">All expiry</option>
                    <option value="expiring">Expiring soon</option>
                    <option value="expired">Expired</option>
                </select>

                {(search || filterStock || filterExpiry) && (
                    <button
                        onClick={() => { setSearch(""); setFilterStock(""); setFilterExpiry(""); }}
                        className="text-sm text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 px-2"
                    >
                        Clear
                    </button>
                )}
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
                            <Boxes size={22} />
                        </div>
                        <p className="text-sm text-slate-500 dark:text-slate-400">
                            {search || filterStock || filterExpiry ? "No items match your filters." : "No inventory records."}
                        </p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead className="bg-slate-50 dark:bg-slate-800/50 text-xs uppercase text-slate-500 dark:text-slate-400">
                                <tr>
                                    <th className="text-left px-4 py-3 font-medium">Product</th>
                                    <th className="text-left px-4 py-3 font-medium">Category</th>
                                    <th className="text-right px-4 py-3 font-medium">On Hand</th>
                                    <th className="text-right px-4 py-3 font-medium">Reorder</th>
                                    <th className="text-center px-4 py-3 font-medium">Stock</th>
                                    <th className="text-left px-4 py-3 font-medium">Nearest Expiry</th>
                                    <th className="text-right px-4 py-3 font-medium">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                                {filtered.map((i) => (
                                    <tr
                                        key={i.productId}
                                        className="hover:bg-slate-50 dark:hover:bg-slate-800/40 cursor-pointer"
                                        onClick={() => openDetail(i)}
                                    >
                                        <td className="px-4 py-3">
                                            <div className="flex items-center gap-2">
                                                <span
                                                    className={`w-2 h-2 rounded-full shrink-0 ${expiryDot[i.expiryStatus]}`}
                                                    title={expiryLabel[i.expiryStatus]}
                                                />
                                                <div>
                                                    <div className="font-medium text-slate-900 dark:text-white">
                                                        {i.productName}
                                                    </div>
                                                    {i.sku && (
                                                        <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
                                                            {i.sku}
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-4 py-3 text-slate-600 dark:text-slate-400">
                                            {i.category}
                                        </td>
                                        <td className="px-4 py-3 text-right font-medium text-slate-900 dark:text-white">
                                            {fmtQty(i.quantityOnHand)}
                                            <span className="text-slate-500 dark:text-slate-400 text-xs ml-1">
                                                {i.unitSymbol}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3 text-right text-slate-500 dark:text-slate-400">
                                            {fmtQty(i.reorderLevel)}
                                        </td>
                                        <td className="px-4 py-3 text-center">
                                            <span className={`inline-block text-[10px] uppercase font-semibold px-2 py-0.5 rounded ${stockBadge[i.stockStatus]}`}>
                                                {stockLabel[i.stockStatus]}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3">
                                            {i.nearestExpiry ? (
                                                <div>
                                                    <div className={`text-sm font-medium ${expiryText[i.expiryStatus]}`}>
                                                        {fmtDate(i.nearestExpiry)}
                                                    </div>
                                                    <div className={`text-[10px] uppercase font-semibold ${expiryText[i.expiryStatus]}`}>
                                                        {expiryLabel[i.expiryStatus]}
                                                    </div>
                                                </div>
                                            ) : (
                                                <span className="text-xs text-slate-400">—</span>
                                            )}
                                        </td>
                                        <td className="px-4 py-3 text-right" onClick={(e) => e.stopPropagation()}>
                                            <button
                                                onClick={() => openAdjust(i)}
                                                className="text-xs font-medium px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white transition"
                                            >
                                                Adjust
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* Adjust modal */}
            {adjustTarget && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 overflow-y-auto">
                    <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-lg w-full p-6 border border-slate-200 dark:border-slate-800 my-8">
                        <div className="flex items-center justify-between mb-2">
                            <h3 className="font-semibold text-slate-900 dark:text-white">
                                Adjust Inventory
                            </h3>
                            <button
                                type="button"
                                onClick={() => setAdjustTarget(null)}
                                className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                            >
                                <X size={16} />
                            </button>
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mb-5">
                            {adjustTarget.productName} — current stock: {fmtQty(adjustTarget.quantityOnHand)} {adjustTarget.unitSymbol}
                        </p>

                        <form onSubmit={saveAdjust} className="space-y-4">
                            <label className="block">
                                <span className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                                    Type <span className="text-red-500">*</span>
                                </span>
                                <div className="grid grid-cols-2 gap-2">
                                    {["Received", "Sold", "Wasted", "Correction"].map((t) => (
                                        <button
                                            key={t}
                                            type="button"
                                            onClick={() => setAdjustForm({ ...adjustForm, type: t })}
                                            className={`px-3 py-2 rounded-lg text-sm border transition ${
                                                adjustForm.type === t
                                                    ? "border-emerald-500 bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 font-medium"
                                                    : "border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:border-slate-300 dark:hover:border-slate-700"
                                            }`}
                                        >
                                            {t}
                                        </button>
                                    ))}
                                </div>
                            </label>

                            <label className="block">
                                <span className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                                    Quantity <span className="text-red-500">*</span>
                                </span>
                                <input
                                    type="number"
                                    step="0.001"
                                    min="0.001"
                                    value={adjustForm.quantity}
                                    onChange={(e) => setAdjustForm({ ...adjustForm, quantity: e.target.value })}
                                    required
                                    className={inputCls}
                                    placeholder="0"
                                />
                                <span className="block text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                                    {adjustForm.type === "Received"
                                        ? "This will create a new batch."
                                        : "This will deduct from oldest batches first (FIFO)."}
                                </span>
                            </label>

                            {adjustForm.type === "Received" && (
                                <label className="block">
                                    <span className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                                        Expiry Date
                                    </span>
                                    <input
                                        type="date"
                                        value={adjustForm.expiryDate}
                                        onChange={(e) => setAdjustForm({ ...adjustForm, expiryDate: e.target.value })}
                                        className={inputCls}
                                    />
                                    <span className="block text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                                        Leave empty if the product does not expire.
                                    </span>
                                </label>
                            )}

                            <label className="block">
                                <span className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                                    Reference (optional)
                                </span>
                                <input
                                    type="text"
                                    value={adjustForm.referenceNumber}
                                    onChange={(e) => setAdjustForm({ ...adjustForm, referenceNumber: e.target.value })}
                                    className={inputCls + " font-mono"}
                                    placeholder="PO number, invoice #..."
                                />
                            </label>

                            <label className="block">
                                <span className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                                    Notes (optional)
                                </span>
                                <textarea
                                    value={adjustForm.notes}
                                    onChange={(e) => setAdjustForm({ ...adjustForm, notes: e.target.value })}
                                    rows={2}
                                    className={inputCls + " resize-none"}
                                />
                            </label>

                            {adjustError && (
                                <div className="flex items-start gap-2 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/40 text-red-700 dark:text-red-300 text-sm rounded-lg px-3 py-2">
                                    <AlertCircle size={14} className="shrink-0 mt-0.5" />
                                    <span>{adjustError}</span>
                                </div>
                            )}

                            <div className="flex justify-end gap-3 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setAdjustTarget(null)}
                                    disabled={adjustSaving}
                                    className="px-4 py-2 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={adjustSaving}
                                    className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold bg-emerald-600 hover:bg-emerald-700 text-white transition disabled:opacity-60"
                                >
                                    {adjustSaving && <Loader2 className="animate-spin" size={14} />}
                                    Apply
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Detail drawer */}
            {detailProductId && (
                <div className="fixed inset-0 z-50 flex justify-end">
                    <div className="absolute inset-0 bg-black/50" onClick={closeDetail} />
                    <div className="relative w-full max-w-xl h-full bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 shadow-2xl overflow-y-auto">
                        <div className="sticky top-0 bg-white/95 dark:bg-slate-900/95 backdrop-blur border-b border-slate-200 dark:border-slate-800 px-6 py-4 flex items-center justify-between z-10">
                            <div>
                                <h3 className="font-semibold text-slate-900 dark:text-white">
                                    {detail?.summary?.productName || "Loading..."}
                                </h3>
                                {detail?.summary?.sku && (
                                    <div className="text-xs text-slate-500 dark:text-slate-400 font-mono mt-0.5">
                                        {detail.summary.sku} · {detail.summary.category}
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

                        {detailLoading || !detail ? (
                            <div className="p-8 flex items-center justify-center text-slate-500 dark:text-slate-400">
                                <Loader2 className="animate-spin mr-2" size={18} /> Loading...
                            </div>
                        ) : (
                            <div className="p-6 space-y-6">
                                {/* Stock summary */}
                                <div className="grid grid-cols-3 gap-3">
                                    <Stat label="On hand" value={fmtQty(detail.summary.quantityOnHand)} />
                                    <Stat label="Reorder at" value={fmtQty(detail.summary.reorderLevel)} />
                                    <Stat
                                        label="Status"
                                        value={stockLabel[detail.summary.stockStatus]}
                                        tone={detail.summary.stockStatus}
                                    />
                                </div>

                                {/* Reorder settings */}
                                <form onSubmit={saveReorder} className="bg-slate-50 dark:bg-slate-800/50 rounded-xl p-4">
                                    <div className="text-xs font-semibold uppercase text-slate-500 dark:text-slate-400 mb-3">
                                        Alert settings
                                    </div>
                                    <div className="grid grid-cols-2 gap-3">
                                        <label className="block">
                                            <span className="text-xs text-slate-600 dark:text-slate-400 mb-1 block">Reorder level</span>
                                            <input
                                                type="number"
                                                step="0.001"
                                                min="0"
                                                value={reorderForm.reorderLevel}
                                                onChange={(e) => setReorderForm({ ...reorderForm, reorderLevel: e.target.value })}
                                                className={inputCls}
                                            />
                                        </label>
                                        <label className="block">
                                            <span className="text-xs text-slate-600 dark:text-slate-400 mb-1 block">Expiry alert (days)</span>
                                            <input
                                                type="number"
                                                min="0"
                                                max="365"
                                                value={reorderForm.expiryAlertDays}
                                                onChange={(e) => setReorderForm({ ...reorderForm, expiryAlertDays: e.target.value })}
                                                className={inputCls}
                                            />
                                        </label>
                                    </div>
                                    <button
                                        type="submit"
                                        disabled={reorderSaving}
                                        className="mt-3 flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white transition disabled:opacity-60"
                                    >
                                        {reorderSaving && <Loader2 className="animate-spin" size={12} />}
                                        Save settings
                                    </button>
                                </form>

                                {/* Batches */}
                                <div>
                                    <div className="text-xs font-semibold uppercase text-slate-500 dark:text-slate-400 mb-3">
                                        Batches ({detail.batches.filter((b) => Number(b.quantityRemaining) > 0).length} with stock)
                                    </div>
                                    {detail.batches.length === 0 ? (
                                        <p className="text-sm text-slate-500 dark:text-slate-400">No batches yet.</p>
                                    ) : (
                                        <div className="space-y-2">
                                            {detail.batches.map((b) => (
                                                <div
                                                    key={b.id}
                                                    className="flex items-center justify-between border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2"
                                                >
                                                    <div className="flex items-center gap-2 min-w-0">
                                                        <span className={`w-2 h-2 rounded-full shrink-0 ${expiryDot[b.expiryStatus]}`} />
                                                        <div className="min-w-0">
                                                            <div className="text-sm font-medium text-slate-900 dark:text-white">
                                                                {fmtQty(b.quantityRemaining)} of {fmtQty(b.quantityReceived)} left
                                                            </div>
                                                            <div className="text-[11px] text-slate-500 dark:text-slate-400">
                                                                {b.expiryDate ? `Expires ${fmtDate(b.expiryDate)}` : "No expiry"}
                                                                {b.daysUntilExpiry != null && (
                                                                    <span className={`ml-1 ${expiryText[b.expiryStatus]}`}>
                                                                        ({b.daysUntilExpiry < 0 ? `${Math.abs(b.daysUntilExpiry)}d ago` : `${b.daysUntilExpiry}d left`})
                                                                    </span>
                                                                )}
                                                            </div>
                                                            {b.referenceNumber && (
                                                                <div className="text-[10px] font-mono text-slate-400 mt-0.5">
                                                                    {b.referenceNumber}
                                                                </div>
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>

                                {/* Transactions */}
                                <div>
                                    <div className="text-xs font-semibold uppercase text-slate-500 dark:text-slate-400 mb-3 flex items-center gap-1.5">
                                        <History size={12} /> Recent transactions
                                    </div>
                                    {detail.recentTransactions.length === 0 ? (
                                        <p className="text-sm text-slate-500 dark:text-slate-400">No transactions yet.</p>
                                    ) : (
                                        <div className="space-y-1">
                                            {detail.recentTransactions.map((t) => (
                                                <div
                                                    key={t.id}
                                                    className="flex items-center justify-between text-sm border-b border-slate-100 dark:border-slate-800 py-2"
                                                >
                                                    <div className="flex items-center gap-2">
                                                        {t.type === "Received" ? (
                                                            <Plus size={14} className="text-emerald-600 dark:text-emerald-400" />
                                                        ) : (
                                                            <Minus size={14} className="text-red-500" />
                                                        )}
                                                        <span className="text-slate-700 dark:text-slate-300">{t.type}</span>
                                                    </div>
                                                    <div className="flex items-center gap-3">
                                                        <span className="font-mono text-slate-900 dark:text-white">
                                                            {t.type === "Received" ? "+" : "-"}{fmtQty(t.quantity)}
                                                        </span>
                                                        <span className="text-[11px] text-slate-400 w-24 text-right">
                                                            {fmtDate(t.createdAt)}
                                                        </span>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}

/* ---------- small helper components ---------- */

const inputCls =
    "w-full px-3 py-2 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-300 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm";

const selectCls =
    "px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-300 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm";

function SummaryCard({ icon: Icon, label, value, color }) {
    return (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
            <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">{label}</span>
                <Icon size={16} className={color} />
            </div>
            <div className={`text-2xl font-bold ${color}`}>{value}</div>
        </div>
    );
}

function Stat({ label, value, tone }) {
    const tones = {
        ok: "text-emerald-600 dark:text-emerald-400",
        low: "text-amber-600 dark:text-amber-400",
        out: "text-red-600 dark:text-red-400",
    };
    return (
        <div className="bg-slate-50 dark:bg-slate-800/50 rounded-lg p-3">
            <div className="text-[10px] uppercase font-semibold text-slate-500 dark:text-slate-400">{label}</div>
            <div className={`text-lg font-bold ${tone ? tones[tone] : "text-slate-900 dark:text-white"}`}>
                {value}
            </div>
        </div>
    );
}