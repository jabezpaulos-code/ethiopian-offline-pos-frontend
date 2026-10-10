import { useEffect, useMemo, useState } from "react";
import {
    Plus, Pencil, Trash2, Loader2, AlertCircle, CheckCircle2,
    Wallet, X, Search, Calendar, Tag,
} from "lucide-react";
import { expensesService, EXPENSE_CATEGORIES } from "../services/expensesService";
import { suppliersService } from "../services/suppliersService";
import ConfirmDialog from "../components/ConfirmDialog";
import { useAuth } from "../contexts/AuthContext";

function fmt(n) { return Number(n || 0).toFixed(2); }
function fmtDate(d) {
    if (!d) return "—";
    return new Date(d).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
}
function dateOnly(d) {
    const x = new Date(d);
    return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`;
}

const emptyForm = {
    category: "Other",
    description: "",
    amount: "",
    expenseDate: dateOnly(new Date()),
    supplierId: "",
    reference: "",
    notes: "",
};

const categoryColors = {
    Rent: "bg-purple-100 dark:bg-purple-500/20 text-purple-700 dark:text-purple-400",
    Utilities: "bg-blue-100 dark:bg-blue-500/20 text-blue-700 dark:text-blue-400",
    Salaries: "bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400",
    Transport: "bg-amber-100 dark:bg-amber-500/20 text-amber-700 dark:text-amber-400",
    Marketing: "bg-pink-100 dark:bg-pink-500/20 text-pink-700 dark:text-pink-400",
    Maintenance: "bg-orange-100 dark:bg-orange-500/20 text-orange-700 dark:text-orange-400",
    Supplies: "bg-cyan-100 dark:bg-cyan-500/20 text-cyan-700 dark:text-cyan-400",
    Other: "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300",
};

export default function ExpensesPage() {
    const { hasPermission } = useAuth();

    const [items, setItems] = useState([]);
    const [suppliers, setSuppliers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const [search, setSearch] = useState("");
    const [filterCategory, setFilterCategory] = useState("");
    const [fromDate, setFromDate] = useState("");
    const [toDate, setToDate] = useState("");

    const [modalOpen, setModalOpen] = useState(false);
    const [editing, setEditing] = useState(null);
    const [form, setForm] = useState(emptyForm);
    const [formError, setFormError] = useState("");
    const [saving, setSaving] = useState(false);

    const [deleteTarget, setDeleteTarget] = useState(null);
    const [deleting, setDeleting] = useState(false);

    const canCreate = hasPermission("Expenses.Create");
    const canEdit = hasPermission("Expenses.Edit");
    const canDelete = hasPermission("Expenses.Delete");

    async function load() {
        setLoading(true); setError("");
        try {
            const [list, sups] = await Promise.all([
                expensesService.getAll(),
                suppliersService.getAll().catch(() => []),
            ]);
            setItems(list);
            setSuppliers(sups);
        } catch (err) {
            setError(err?.response?.data?.message || "Could not load expenses.");
        } finally { setLoading(false); }
    }

    useEffect(() => { load(); }, []);

    function flash(msg) {
        setSuccess(msg);
        setTimeout(() => setSuccess(""), 3000);
    }

    function openCreate() {
        setEditing(null);
        setForm({ ...emptyForm, expenseDate: dateOnly(new Date()) });
        setFormError("");
        setModalOpen(true);
    }

    function openEdit(item) {
        setEditing(item);
        setForm({
            category: item.category,
            description: item.description,
            amount: item.amount,
            expenseDate: dateOnly(item.expenseDate),
            supplierId: item.supplierId || "",
            reference: item.reference || "",
            notes: item.notes || "",
        });
        setFormError("");
        setModalOpen(true);
    }

    async function save(e) {
        e.preventDefault();
        setSaving(true);
        setFormError("");
        try {
            const payload = {
                category: form.category,
                description: form.description.trim(),
                amount: Number(form.amount) || 0,
                expenseDate: new Date(form.expenseDate).toISOString(),
                supplierId: form.supplierId ? Number(form.supplierId) : null,
                reference: form.reference.trim() || null,
                notes: form.notes.trim() || null,
            };
            if (editing) {
                await expensesService.update(editing.id, payload);
                flash("Expense updated.");
            } else {
                await expensesService.create(payload);
                flash("Expense recorded.");
            }
            setModalOpen(false);
            await load();
        } catch (err) {
            setFormError(err?.response?.data?.message || "Could not save expense.");
        } finally { setSaving(false); }
    }

    async function confirmDelete() {
        if (!deleteTarget) return;
        setDeleting(true);
        try {
            await expensesService.remove(deleteTarget.id);
            setDeleteTarget(null);
            flash("Expense deleted.");
            await load();
        } catch (err) {
            setError(err?.response?.data?.message || "Could not delete expense.");
            setDeleteTarget(null);
        } finally { setDeleting(false); }
    }

    const filtered = useMemo(() => {
        const q = search.toLowerCase().trim();
        return items.filter((i) => {
            if (q) {
                const hay = `${i.description} ${i.reference || ""} ${i.supplierName || ""} ${i.username}`.toLowerCase();
                if (!hay.includes(q)) return false;
            }
            if (filterCategory && i.category !== filterCategory) return false;
            if (fromDate) {
                const d = dateOnly(i.expenseDate);
                if (d < fromDate) return false;
            }
            if (toDate) {
                const d = dateOnly(i.expenseDate);
                if (d > toDate) return false;
            }
            return true;
        });
    }, [items, search, filterCategory, fromDate, toDate]);

    const stats = useMemo(() => {
        const total = filtered.reduce((s, i) => s + Number(i.amount), 0);
        const byCat = {};
        for (const i of filtered) {
            byCat[i.category] = (byCat[i.category] || 0) + Number(i.amount);
        }
        return { count: filtered.length, total, byCat };
    }, [filtered]);

    const hasFilters = search || filterCategory || fromDate || toDate;

    return (
        <div className="space-y-6">
            <div className="flex items-start justify-between gap-4 flex-wrap">
                <div>
                    <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Expenses</h2>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                        Track business spending outside of purchases.
                    </p>
                </div>
                {canCreate && (
                    <button
                        onClick={openCreate}
                        className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold px-4 py-2 rounded-lg transition"
                    >
                        <Plus size={16} /> New Expense
                    </button>
                )}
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

            {/* Summary */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
                    <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Entries</div>
                    <div className="text-2xl font-bold text-blue-600 dark:text-blue-400 mt-1">{stats.count}</div>
                </div>
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
                    <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Total</div>
                    <div className="text-2xl font-bold text-red-600 dark:text-red-400 mt-1">Br {fmt(stats.total)}</div>
                </div>
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 col-span-2">
                    <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">Top categories</div>
                    <div className="flex flex-wrap gap-1.5">
                        {Object.entries(stats.byCat)
                            .sort((a, b) => b[1] - a[1])
                            .slice(0, 4)
                            .map(([cat, amt]) => (
                                <span key={cat} className={`text-[10px] px-2 py-0.5 rounded font-medium ${categoryColors[cat] || categoryColors.Other}`}>
                                    {cat}: Br {fmt(amt)}
                                </span>
                            ))}
                        {Object.keys(stats.byCat).length === 0 && (
                            <span className="text-xs text-slate-400">No data yet</span>
                        )}
                    </div>
                </div>
            </div>

            {/* Filters */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3">
                <div className="flex flex-wrap gap-3 items-center">
                    <div className="relative flex-1 min-w-[200px]">
                        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search description, ref, supplier..."
                            className="w-full pl-9 pr-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white placeholder-slate-400 border border-slate-300 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm"
                        />
                    </div>
                    <select
                        value={filterCategory}
                        onChange={(e) => setFilterCategory(e.target.value)}
                        className={selectCls}
                    >
                        <option value="">All categories</option>
                        {EXPENSE_CATEGORIES.map((c) => (
                            <option key={c} value={c}>{c}</option>
                        ))}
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
                    {hasFilters && (
                        <button
                            onClick={() => { setSearch(""); setFilterCategory(""); setFromDate(""); setToDate(""); }}
                            className="text-sm text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 px-2 ml-auto"
                        >
                            Clear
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
                            <Wallet size={22} />
                        </div>
                        <p className="text-sm text-slate-500 dark:text-slate-400">
                            {hasFilters ? "No expenses match your filters." : "No expenses yet."}
                        </p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead className="bg-slate-50 dark:bg-slate-800/50 text-xs uppercase text-slate-500 dark:text-slate-400">
                                <tr>
                                    <th className="text-left px-4 py-3 font-medium">Date</th>
                                    <th className="text-left px-4 py-3 font-medium">Category</th>
                                    <th className="text-left px-4 py-3 font-medium">Description</th>
                                    <th className="text-left px-4 py-3 font-medium">Supplier</th>
                                    <th className="text-left px-4 py-3 font-medium">Ref</th>
                                    <th className="text-right px-4 py-3 font-medium">Amount</th>
                                    <th className="text-right px-4 py-3 font-medium">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                                {filtered.map((e) => (
                                    <tr key={e.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                                        <td className="px-4 py-3 text-slate-600 dark:text-slate-400">{fmtDate(e.expenseDate)}</td>
                                        <td className="px-4 py-3">
                                            <span className={`inline-block text-[10px] uppercase font-semibold px-2 py-0.5 rounded ${categoryColors[e.category] || categoryColors.Other}`}>
                                                {e.category}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3 text-slate-900 dark:text-white">{e.description}</td>
                                        <td className="px-4 py-3 text-slate-600 dark:text-slate-400">{e.supplierName || "—"}</td>
                                        <td className="px-4 py-3 font-mono text-xs text-slate-500 dark:text-slate-400">{e.reference || "—"}</td>
                                        <td className="px-4 py-3 text-right font-medium text-red-600 dark:text-red-400 font-mono">Br {fmt(e.amount)}</td>
                                        <td className="px-4 py-3 text-right">
                                            <div className="flex justify-end gap-1">
                                                {canEdit && (
                                                    <button
                                                        onClick={() => openEdit(e)}
                                                        className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                                                        title="Edit"
                                                    >
                                                        <Pencil size={15} />
                                                    </button>
                                                )}
                                                {canDelete && (
                                                    <button
                                                        onClick={() => setDeleteTarget(e)}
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

            {/* Modal */}
            {modalOpen && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 overflow-y-auto">
                    <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-lg w-full p-6 border border-slate-200 dark:border-slate-800 my-8">
                        <div className="flex items-center justify-between mb-5">
                            <h3 className="font-semibold text-slate-900 dark:text-white">
                                {editing ? "Edit Expense" : "New Expense"}
                            </h3>
                            <button
                                type="button"
                                onClick={() => setModalOpen(false)}
                                className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                            >
                                <X size={16} />
                            </button>
                        </div>

                        <form onSubmit={save} className="space-y-4">
                            <div className="grid grid-cols-2 gap-4">
                                <label className="block">
                                    <span className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                                        Category <span className="text-red-500">*</span>
                                    </span>
                                    <select
                                        value={form.category}
                                        onChange={(e) => setForm({ ...form, category: e.target.value })}
                                        required
                                        className={inputCls}
                                    >
                                        {EXPENSE_CATEGORIES.map((c) => (
                                            <option key={c} value={c}>{c}</option>
                                        ))}
                                    </select>
                                </label>
                                <label className="block">
                                    <span className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                                        Amount <span className="text-red-500">*</span>
                                    </span>
                                    <input
                                        type="number"
                                        step="0.01"
                                        min="0.01"
                                        value={form.amount}
                                        onChange={(e) => setForm({ ...form, amount: e.target.value })}
                                        required
                                        className={inputCls + " font-mono"}
                                    />
                                </label>
                            </div>

                            <label className="block">
                                <span className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                                    Description <span className="text-red-500">*</span>
                                </span>
                                <input
                                    type="text"
                                    value={form.description}
                                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                                    required
                                    autoFocus
                                    placeholder="e.g. October electricity bill"
                                    className={inputCls}
                                />
                            </label>

                            <div className="grid grid-cols-2 gap-4">
                                <label className="block">
                                    <span className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                                        Date <span className="text-red-500">*</span>
                                    </span>
                                    <input
                                        type="date"
                                        value={form.expenseDate}
                                        onChange={(e) => setForm({ ...form, expenseDate: e.target.value })}
                                        required
                                        className={inputCls}
                                    />
                                </label>
                                <label className="block">
                                    <span className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                                        Reference
                                    </span>
                                    <input
                                        type="text"
                                        value={form.reference}
                                        onChange={(e) => setForm({ ...form, reference: e.target.value })}
                                        placeholder="Invoice #, receipt #..."
                                        className={inputCls + " font-mono"}
                                    />
                                </label>
                            </div>

                            <label className="block">
                                <span className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                                    Supplier / Vendor (optional)
                                </span>
                                <select
                                    value={form.supplierId}
                                    onChange={(e) => setForm({ ...form, supplierId: e.target.value })}
                                    className={inputCls}
                                >
                                    <option value="">— None —</option>
                                    {suppliers.map((s) => (
                                        <option key={s.id} value={s.id}>{s.name}</option>
                                    ))}
                                </select>
                            </label>

                            <label className="block">
                                <span className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                                    Notes
                                </span>
                                <textarea
                                    value={form.notes}
                                    onChange={(e) => setForm({ ...form, notes: e.target.value })}
                                    rows={2}
                                    className={inputCls + " resize-none"}
                                />
                            </label>

                            {formError && (
                                <div className="flex items-start gap-2 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/40 text-red-700 dark:text-red-300 text-sm rounded-lg px-3 py-2">
                                    <AlertCircle size={14} className="shrink-0 mt-0.5" />
                                    <span>{formError}</span>
                                </div>
                            )}

                            <div className="flex justify-end gap-3 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setModalOpen(false)}
                                    disabled={saving}
                                    className="px-4 py-2 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={saving}
                                    className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold bg-emerald-600 hover:bg-emerald-700 text-white transition disabled:opacity-60"
                                >
                                    {saving && <Loader2 className="animate-spin" size={14} />}
                                    {editing ? "Save Changes" : "Record Expense"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            <ConfirmDialog
                open={!!deleteTarget}
                title="Delete expense?"
                message={
                    deleteTarget
                        ? `Delete "${deleteTarget.description}" (Br ${fmt(deleteTarget.amount)})? This cannot be undone.`
                        : ""
                }
                confirmLabel="Delete"
                loading={deleting}
                onCancel={() => setDeleteTarget(null)}
                onConfirm={confirmDelete}
            />
        </div>
    );
}

const inputCls =
    "w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-300 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm";

const selectCls =
    "px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-300 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm";

const dateCls =
    "px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-300 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm";