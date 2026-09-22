import { useEffect, useState } from "react";
import {
    Plus, Pencil, Trash2, Loader2, AlertCircle, CheckCircle2,
    Award, X, Search,
} from "lucide-react";
import { brandsService } from "../services/brandsService";
import ConfirmDialog from "../components/ConfirmDialog";

const emptyForm = { name: "", description: "" };

export default function BrandsPage() {
    const [items, setItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [search, setSearch] = useState("");

    const [modalOpen, setModalOpen] = useState(false);
    const [editing, setEditing] = useState(null);
    const [form, setForm] = useState(emptyForm);
    const [formError, setFormError] = useState("");
    const [saving, setSaving] = useState(false);

    const [deleteTarget, setDeleteTarget] = useState(null);
    const [deleting, setDeleting] = useState(false);

    async function load() {
        setLoading(true);
        setError("");
        try {
            const data = await brandsService.getAll();
            setItems(data);
        } catch (err) {
            setError(err?.response?.data?.message || "Could not load brands.");
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => { load(); }, []);

    function openCreate() {
        setEditing(null);
        setForm(emptyForm);
        setFormError("");
        setModalOpen(true);
    }

    function openEdit(item) {
        setEditing(item);
        setForm({ name: item.name, description: item.description || "" });
        setFormError("");
        setModalOpen(true);
    }

    async function save(e) {
        e.preventDefault();
        setSaving(true);
        setFormError("");
        try {
            if (editing) {
                await brandsService.update(editing.id, form);
                flash("Brand updated.");
            } else {
                await brandsService.create(form);
                flash("Brand created.");
            }
            setModalOpen(false);
            await load();
        } catch (err) {
            setFormError(
                err?.response?.data?.message ||
                err?.message ||
                "Could not save brand."
            );
        } finally {
            setSaving(false);
        }
    }

    async function confirmDelete() {
        if (!deleteTarget) return;
        setDeleting(true);
        try {
            await brandsService.remove(deleteTarget.id);
            setDeleteTarget(null);
            flash("Brand deleted.");
            await load();
        } catch (err) {
            setError(
                err?.response?.data?.message ||
                "Could not delete brand."
            );
            setDeleteTarget(null);
        } finally {
            setDeleting(false);
        }
    }

    function flash(msg) {
        setSuccess(msg);
        setTimeout(() => setSuccess(""), 3000);
    }

    const filtered = items.filter((i) =>
        i.name.toLowerCase().includes(search.toLowerCase())
    );

    return (
        <div className="space-y-6">
            <div className="flex items-start justify-between gap-4 flex-wrap">
                <div>
                    <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
                        Brands
                    </h2>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                        Product brands and manufacturers.
                    </p>
                </div>
                <button
                    onClick={openCreate}
                    className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold px-4 py-2 rounded-lg transition"
                >
                    <Plus size={16} /> New Brand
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

            <div className="relative max-w-sm">
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search brands..."
                    className="w-full pl-9 pr-3 py-2 rounded-lg bg-white dark:bg-slate-900 text-slate-900 dark:text-white placeholder-slate-400 border border-slate-300 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm"
                />
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                {loading ? (
                    <div className="p-8 flex items-center justify-center text-slate-500 dark:text-slate-400">
                        <Loader2 className="animate-spin mr-2" size={18} /> Loading...
                    </div>
                ) : filtered.length === 0 ? (
                    <div className="p-12 text-center">
                        <div className="w-12 h-12 mx-auto rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400 mb-3">
                            <Award size={22} />
                        </div>
                        <p className="text-sm text-slate-500 dark:text-slate-400">
                            {search ? "No brands match your search." : "No brands yet."}
                        </p>
                    </div>
                ) : (
                    <table className="w-full text-sm">
                        <thead className="bg-slate-50 dark:bg-slate-800/50 text-xs uppercase text-slate-500 dark:text-slate-400">
                            <tr>
                                <th className="text-left px-4 py-3 font-medium">ID</th>
                                <th className="text-left px-4 py-3 font-medium">Name</th>
                                <th className="text-left px-4 py-3 font-medium">Description</th>
                                <th className="text-right px-4 py-3 font-medium">Products</th>
                                <th className="text-right px-4 py-3 font-medium">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                            {filtered.map((b) => (
                                <tr key={b.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                                    <td className="px-4 py-3 text-slate-500 dark:text-slate-400 font-mono">{b.id}</td>
                                    <td className="px-4 py-3 font-medium text-slate-900 dark:text-white">{b.name}</td>
                                    <td className="px-4 py-3 text-slate-600 dark:text-slate-400">{b.description || "—"}</td>
                                    <td className="px-4 py-3 text-right text-slate-600 dark:text-slate-400">{b.productCount}</td>
                                    <td className="px-4 py-3">
                                        <div className="flex justify-end gap-1">
                                            <button
                                                onClick={() => openEdit(b)}
                                                className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                                                title="Edit"
                                            >
                                                <Pencil size={15} />
                                            </button>
                                            <button
                                                onClick={() => setDeleteTarget(b)}
                                                className="w-8 h-8 rounded-lg flex items-center justify-center text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 transition"
                                                title="Delete"
                                            >
                                                <Trash2 size={15} />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>

            {modalOpen && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-md w-full p-6 border border-slate-200 dark:border-slate-800">
                        <div className="flex items-center justify-between mb-5">
                            <h3 className="font-semibold text-slate-900 dark:text-white">
                                {editing ? "Edit Brand" : "New Brand"}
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
                            <label className="block">
                                <span className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                                    Name <span className="text-red-500">*</span>
                                </span>
                                <input
                                    type="text"
                                    value={form.name}
                                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                                    required
                                    autoFocus
                                    placeholder="e.g. Coca-Cola"
                                    className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-300 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm"
                                />
                            </label>

                            <label className="block">
                                <span className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                                    Description
                                </span>
                                <textarea
                                    value={form.description}
                                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                                    rows={3}
                                    className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-300 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm resize-none"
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
                                    {editing ? "Save Changes" : "Create"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            <ConfirmDialog
                open={!!deleteTarget}
                title="Delete brand?"
                message={
                    deleteTarget
                        ? `Are you sure you want to delete "${deleteTarget.name}"? This cannot be undone.`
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