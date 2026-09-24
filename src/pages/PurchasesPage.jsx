import { useEffect, useMemo, useState } from "react";
import {
    Plus, Pencil, Trash2, Loader2, AlertCircle, CheckCircle2,
    Truck, X, Search, Check, XCircle, PackageCheck, FileText,
} from "lucide-react";
import { purchasesService } from "../services/purchasesService";
import PurchaseFormModal from "../components/PurchaseFormModal";
import ConfirmDialog from "../components/ConfirmDialog";

const statusBadge = {
    Draft: "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300",
    Ordered: "bg-blue-100 dark:bg-blue-500/20 text-blue-700 dark:text-blue-400",
    Received: "bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400",
    Cancelled: "bg-red-100 dark:bg-red-500/20 text-red-700 dark:text-red-400",
};

function fmtDate(d) {
    if (!d) return "—";
    return new Date(d).toLocaleDateString(undefined, {
        year: "numeric", month: "short", day: "numeric",
    });
}

export default function PurchasesPage() {
    const [items, setItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [search, setSearch] = useState("");
    const [filterStatus, setFilterStatus] = useState("");

    const [formOpen, setFormOpen] = useState(false);
    const [editing, setEditing] = useState(null);

    const [deleteTarget, setDeleteTarget] = useState(null);
    const [deleting, setDeleting] = useState(false);

    const [actionTarget, setActionTarget] = useState(null); // { purchase, action }
    const [actionRunning, setActionRunning] = useState(false);

    const [detailId, setDetailId] = useState(null);
    const [detail, setDetail] = useState(null);

    async function load() {
        setLoading(true);
        setError("");
        try {
            const data = await purchasesService.getAll();
            setItems(data);
        } catch (err) {
            setError(err?.response?.data?.message || "Could not load purchases.");
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => { load(); }, []);

    function flash(msg) {
        setSuccess(msg);
        setTimeout(() => setSuccess(""), 3000);
    }

    function openCreate() {
        setEditing(null);
        setFormOpen(true);
    }

    function openEdit(p) {
        setEditing(p);
        setFormOpen(true);
    }

    async function handleSaved(msg) {
        setFormOpen(false);
        setEditing(null);
        flash(msg);
        await load();
    }

    async function confirmDelete() {
        if (!deleteTarget) return;
        setDeleting(true);
        try {
            await purchasesService.remove(deleteTarget.id);
            setDeleteTarget(null);
            flash("Purchase deleted.");
            await load();
        } catch (err) {
            setError(err?.response?.data?.message || "Could not delete purchase.");
            setDeleteTarget(null);
        } finally {
            setDeleting(false);
        }
    }

    async function runAction() {
        if (!actionTarget) return;
        setActionRunning(true);
        try {
            const { purchase, action } = actionTarget;
            if (action === "order") await purchasesService.markOrdered(purchase.id);
            if (action === "receive") await purchasesService.receive(purchase.id);
            if (action === "cancel") await purchasesService.cancel(purchase.id);
            setActionTarget(null);
            flash(`Purchase ${action}ed.`);
            await load();
        } catch (err) {
            setError(err?.response?.data?.message || "Action failed.");
            setActionTarget(null);
        } finally {
            setActionRunning(false);
        }
    }

    async function openDetail(p) {
        setDetailId(p.id);
        setDetail(null);
        try {
            const data = await purchasesService.getById(p.id);
            setDetail(data);
        } catch (err) {
            setError(err?.response?.data?.message || "Could not load detail.");
        }
    }

    function closeDetail() {
        setDetailId(null);
        setDetail(null);
    }

    const filtered = useMemo(() => {
        const q = search.toLowerCase().trim();
        return items.filter((p) => {
            if (q) {
                const hay = `${p.purchaseNumber} ${p.supplierName} ${p.username}`.toLowerCase();
                if (!hay.includes(q)) return false;
            }
            if (filterStatus && p.status !== filterStatus) return false;
            return true;
        });
    }, [items, search, filterStatus]);

    const actionTitle = {
        order: "Mark as Ordered?",
        receive: "Receive this purchase?",
        cancel: "Cancel this purchase?",
    };
    const actionMessage = (p) =>
        !p ? "" : (
            <>
                <div className="text-sm text-slate-700 dark:text-slate-300 mb-2">
                    <strong>{p.purchaseNumber}</strong> from <strong>{p.supplierName}</strong>
                </div>
                {actionTarget?.action === "receive" && (
                    <div className="text-xs text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 rounded-lg px-3 py-2">
                        Stock will be added to inventory and batches created with the expiry dates you entered.
                    </div>
                )}
                {actionTarget?.action === "cancel" && (
                    <div className="text-xs text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 rounded-lg px-3 py-2">
                        This cannot be undone. The purchase will be marked Cancelled.
                    </div>
                )}
            </>
        );

    return (
        <div className="space-y-6">
            <div className="flex items-start justify-between gap-4 flex-wrap">
                <div>
                    <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
                        Purchases
                    </h2>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                        Purchase orders to suppliers. Receiving a PO adds stock to inventory.
                    </p>
                </div>
                <button
                    onClick={openCreate}
                    className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold px-4 py-2 rounded-lg transition"
                >
                    <Plus size={16} /> New Purchase Order
                </button>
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

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-wrap gap-3 items-center">
                <div className="relative flex-1 min-w-[200px]">
                    <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                        type="text"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search by PO number, supplier, or user..."
                        className="w-full pl-9 pr-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white placeholder-slate-400 border border-slate-300 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm"
                    />
                </div>
                <select
                    value={filterStatus}
                    onChange={(e) => setFilterStatus(e.target.value)}
                    className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-300 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm"
                >
                    <option value="">All status</option>
                    <option value="Draft">Draft</option>
                    <option value="Ordered">Ordered</option>
                    <option value="Received">Received</option>
                    <option value="Cancelled">Cancelled</option>
                </select>
                {(search || filterStatus) && (
                    <button
                        onClick={() => { setSearch(""); setFilterStatus(""); }}
                        className="text-sm text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 px-2"
                    >
                        Clear
                    </button>
                )}
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                {loading ? (
                    <div className="p-8 flex items-center justify-center text-slate-500 dark:text-slate-400">
                        <Loader2 className="animate-spin mr-2" size={18} /> Loading...
                    </div>
                ) : filtered.length === 0 ? (
                    <div className="p-12 text-center">
                        <div className="w-12 h-12 mx-auto rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400 mb-3">
                            <Truck size={22} />
                        </div>
                        <p className="text-sm text-slate-500 dark:text-slate-400">
                            {search || filterStatus ? "No purchases match your filters." : "No purchase orders yet."}
                        </p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead className="bg-slate-50 dark:bg-slate-800/50 text-xs uppercase text-slate-500 dark:text-slate-400">
                                <tr>
                                    <th className="text-left px-4 py-3 font-medium">PO #</th>
                                    <th className="text-left px-4 py-3 font-medium">Date</th>
                                    <th className="text-left px-4 py-3 font-medium">Supplier</th>
                                    <th className="text-right px-4 py-3 font-medium">Total</th>
                                    <th className="text-center px-4 py-3 font-medium">Status</th>
                                    <th className="text-right px-4 py-3 font-medium">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                                {filtered.map((p) => (
                                    <tr
                                        key={p.id}
                                        className="hover:bg-slate-50 dark:hover:bg-slate-800/40 cursor-pointer"
                                        onClick={() => openDetail(p)}
                                    >
                                        <td className="px-4 py-3 font-mono text-slate-900 dark:text-white">
                                            {p.purchaseNumber}
                                        </td>
                                        <td className="px-4 py-3 text-slate-600 dark:text-slate-400">
                                            {fmtDate(p.purchaseDate)}
                                        </td>
                                        <td className="px-4 py-3 text-slate-600 dark:text-slate-400">
                                            {p.supplierName}
                                        </td>
                                        <td className="px-4 py-3 text-right font-medium text-slate-900 dark:text-white">
                                            Br {Number(p.total).toFixed(2)}
                                        </td>
                                        <td className="px-4 py-3 text-center">
                                            <span className={`inline-block text-[10px] uppercase font-semibold px-2 py-0.5 rounded ${statusBadge[p.status] || statusBadge.Draft}`}>
                                                {p.status}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3 text-right" onClick={(e) => e.stopPropagation()}>
                                            <div className="flex justify-end gap-1">
                                                {p.status === "Draft" && (
                                                    <>
                                                        <button
                                                            onClick={() => setActionTarget({ purchase: p, action: "order" })}
                                                            className="w-8 h-8 rounded-lg flex items-center justify-center text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-500/10 transition"
                                                            title="Mark as Ordered"
                                                        >
                                                            <FileText size={15} />
                                                        </button>
                                                        <button
                                                            onClick={() => openEdit(p)}
                                                            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                                                            title="Edit"
                                                        >
                                                            <Pencil size={15} />
                                                        </button>
                                                    </>
                                                )}
                                                {(p.status === "Ordered" || p.status === "Draft") && (
                                                    <button
                                                        onClick={() => setActionTarget({ purchase: p, action: "receive" })}
                                                        className="w-8 h-8 rounded-lg flex items-center justify-center text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-500/10 transition"
                                                        title="Receive"
                                                    >
                                                        <PackageCheck size={15} />
                                                    </button>
                                                )}
                                                {(p.status === "Draft" || p.status === "Ordered") && (
                                                    <button
                                                        onClick={() => setActionTarget({ purchase: p, action: "cancel" })}
                                                        className="w-8 h-8 rounded-lg flex items-center justify-center text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-500/10 transition"
                                                        title="Cancel"
                                                    >
                                                        <XCircle size={15} />
                                                    </button>
                                                )}
                                                {p.status !== "Received" && (
                                                    <button
                                                        onClick={() => setDeleteTarget(p)}
                                                        className="w-8 h-8 rounded-lg flex items-center justify-center text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 transition"
                                                        title="Delete"
                                                    >
                                                        <Trash2 size={15} />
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

            <PurchaseFormModal
                open={formOpen}
                editing={editing}
                onClose={() => { setFormOpen(false); setEditing(null); }}
                onSaved={handleSaved}
            />

            <ConfirmDialog
                open={!!deleteTarget}
                title="Delete purchase?"
                message={
                    deleteTarget
                        ? `Delete ${deleteTarget.purchaseNumber}? This cannot be undone.`
                        : ""
                }
                confirmLabel="Delete"
                loading={deleting}
                onCancel={() => setDeleteTarget(null)}
                onConfirm={confirmDelete}
            />

            <ConfirmDialog
                open={!!actionTarget}
                variant={actionTarget?.action === "cancel" ? "danger" : "primary"}
                title={actionTarget ? actionTitle[actionTarget.action] : ""}
                message={actionMessage(actionTarget?.purchase)}
                confirmLabel={
                    actionTarget?.action === "order"
                        ? "Mark Ordered"
                        : actionTarget?.action === "receive"
                        ? "Receive"
                        : "Cancel Purchase"
                }
                loading={actionRunning}
                onCancel={() => setActionTarget(null)}
                onConfirm={runAction}
            />

            {detailId && (
                <div className="fixed inset-0 z-50 flex justify-end">
                    <div className="absolute inset-0 bg-black/50" onClick={closeDetail} />
                    <div className="relative w-full max-w-2xl h-full bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 shadow-2xl overflow-y-auto">
                        <div className="sticky top-0 bg-white/95 dark:bg-slate-900/95 backdrop-blur border-b border-slate-200 dark:border-slate-800 px-6 py-4 flex items-center justify-between z-10">
                            <div>
                                <h3 className="font-semibold text-slate-900 dark:text-white font-mono">
                                    {detail?.purchaseNumber || "..."}
                                </h3>
                                {detail && (
                                    <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                        {detail.supplierName} · {fmtDate(detail.purchaseDate)}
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
                                <div className="flex items-center justify-between">
                                    <span className={`inline-block text-[10px] uppercase font-semibold px-2.5 py-1 rounded ${statusBadge[detail.status]}`}>
                                        {detail.status}
                                    </span>
                                    {detail.receivedAt && (
                                        <span className="text-xs text-slate-500 dark:text-slate-400">
                                            Received {fmtDate(detail.receivedAt)}
                                        </span>
                                    )}
                                </div>

                                {detail.notes && (
                                    <div className="text-sm text-slate-600 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/40 rounded-lg p-3">
                                        {detail.notes}
                                    </div>
                                )}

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
                                                    <th className="text-right px-3 py-2 font-medium">Cost</th>
                                                    <th className="text-right px-3 py-2 font-medium">Total</th>
                                                    <th className="text-left px-3 py-2 font-medium">Expiry</th>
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
                                                            Br {Number(i.unitCost).toFixed(2)}
                                                        </td>
                                                        <td className="px-3 py-2 text-right font-medium text-slate-900 dark:text-white">
                                                            Br {Number(i.total).toFixed(2)}
                                                        </td>
                                                        <td className="px-3 py-2 text-slate-500 dark:text-slate-400 text-xs">
                                                            {i.expiryDate ? fmtDate(i.expiryDate) : "—"}
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>

                                <div className="bg-slate-50 dark:bg-slate-800/50 rounded-xl p-4 space-y-1">
                                    <Row label="Subtotal" value={`Br ${Number(detail.subTotal).toFixed(2)}`} />
                                    <Row label="Discount" value={`- Br ${Number(detail.discount).toFixed(2)}`} />
                                    <Row label="Tax" value={`+ Br ${Number(detail.tax).toFixed(2)}`} />
                                    <div className="border-t border-slate-200 dark:border-slate-700 mt-2 pt-2">
                                        <Row
                                            label="Total"
                                            value={`Br ${Number(detail.total).toFixed(2)}`}
                                            bold
                                        />
                                    </div>
                                </div>
                            </div>
                        )}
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