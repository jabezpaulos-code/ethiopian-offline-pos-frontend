import { useEffect, useMemo, useState } from "react";
import {
    Plus, Pencil, Trash2, Loader2, AlertCircle, CheckCircle2,
    Package, X, Search, ScanLine, RefreshCw, Camera,
} from "lucide-react";
import { store } from "../services/localStore"; // OFFLINE STORE
import ConfirmDialog from "../components/ConfirmDialog";
import BarcodeDisplay from "../components/BarcodeDisplay";
import BarcodeScanner from "../components/BarcodeScanner";
import { TableLoading, TableEmpty } from "../components/TableStates";
import * as T from "../styles/tableStyles";

const emptyForm = {
    name: "",
    sku: "",
    barcode: "",
    purchasePrice: 0,
    sellingPrice: 0,
    stock: 0,           // <-- NEW
    isActive: true,
    categoryId: 1,
    unitId: 1,
    brandId: "",
};

function fmtCurrency(value, symbol = "Br") {
    if (value == null) return "—";
    return `${symbol} ${Number(value).toFixed(2)}`;
}

function generateBarcode() {
    let s = "";
    for (let i = 0; i < 12; i++) s += Math.floor(Math.random() * 10).toString();
    return s;
}

export default function ProductsPage() {
    const [items, setItems] = useState([]);
    const [categories, setCategories] = useState([]);
    const [units, setUnits] = useState([]);
    const [brands, setBrands] = useState([]);
    const [inventoryMap, setInventoryMap] = useState({});

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const [search, setSearch] = useState("");
    const [filterCategory, setFilterCategory] = useState("");
    const [filterBrand, setFilterBrand] = useState("");
    const [filterStatus, setFilterStatus] = useState("");

    const [modalOpen, setModalOpen] = useState(false);
    const [editing, setEditing] = useState(null);
    const [form, setForm] = useState(emptyForm);
    const [formError, setFormError] = useState("");
    const [saving, setSaving] = useState(false);

    const [deleteTarget, setDeleteTarget] = useState(null);
    const [deleting, setDeleting] = useState(false);

    const [scannerModalOpen, setScannerModalOpen] = useState(false);
    const [scannerFilterOpen, setScannerFilterOpen] = useState(false);

    async function loadAll() {
        setLoading(true);
        setError("");
        try {
            const products = await store.getProducts();
            setItems(products.map(p => ({
                ...p,
                purchasePrice: p.purchase_price,
                sellingPrice: p.selling_price,
                stock: p.stock,
                category: p.category,
                isActive: true
            })));
            const cats = await store.getCategories();
            setCategories(cats);
            setUnits([{ id: 1, name: "Piece", symbol: "pcs" }]);
            setBrands([]);
            setInventoryMap({});
        } catch (err) {
            setError(err?.message || "Could not load local products.");
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => { loadAll(); }, []);

    function openCreate() {
        setEditing(null);
        setForm(emptyForm);
        setFormError("");
        setModalOpen(true);
    }

    function openEdit(item) {
        setEditing(item);
        setForm({
            name: item.name,
            sku: item.sku || "",
            barcode: item.barcode || "",
            purchasePrice: item.purchasePrice,
            sellingPrice: item.sellingPrice,
            stock: item.stock ?? 0,   // <-- NEW
            isActive: true,
            categoryId: 1,
            unitId: 1,
            brandId: "",
        });
        setFormError("");
        setModalOpen(true);
    }

    async function save(e) {
        e.preventDefault();
        setSaving(true);
        setFormError("");

        const payload = {
            name: form.name.trim(),
            sku: form.sku.trim() || null,
            barcode: form.barcode.trim() || null,
            purchasePrice: Number(form.purchasePrice) || 0,
            sellingPrice: Number(form.sellingPrice) || 0,
            stock: Number(form.stock) || 0,   // <-- NEW
        };

        try {
            if (editing) {
                flash("Update offline not built yet.");
            } else {
                await store.createProduct(payload);
                flash("Product created offline.");
            }
            setModalOpen(false);
            await loadAll();
        } catch (err) {
            setFormError(err?.message || "Could not save product.");
        } finally {
            setSaving(false);
        }
    }

    async function confirmDelete() {
        if (!deleteTarget) return;
        setDeleting(true);
        try {
            flash("Delete offline not built yet.");
            setDeleteTarget(null);
        } catch (err) {
            setError(err?.message || "Could not delete product.");
            setDeleteTarget(null);
        } finally {
            setDeleting(false);
        }
    }

    function flash(msg) {
        setSuccess(msg);
        setTimeout(() => setSuccess(""), 3000);
    }

    function handleScannerFromModal(code) {
        setForm((f) => ({ ...f, barcode: code }));
    }

    function handleScannerFromFilter(code) {
        setSearch(code);
        flash(`Scanned: ${code}`);
    }

    const filtered = useMemo(() => {
        const q = search.toLowerCase().trim();
        return items.filter((p) => {
            if (q) {
                const hay = `${p.name} ${p.sku || ""} ${p.barcode || ""}`.toLowerCase();
                if (!hay.includes(q)) return false;
            }
            return true;
        });
    }, [items, search]);

    const hasFilters = search || filterStatus;

    return (
        <div className="space-y-6">
            <div className="flex items-start justify-between gap-4 flex-wrap">
                <div>
                    <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
                        Products
                    </h2>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                        Manage your product catalog.
                    </p>
                </div>
                <button
                    onClick={openCreate}
                    className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold px-4 py-2 rounded-lg transition"
                >
                    <Plus size={16} /> New Product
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
                        placeholder="Search by name, SKU, or barcode..."
                        className="w-full pl-9 pr-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white placeholder-slate-400 border border-slate-300 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm"
                    />
                </div>

                <button
                    type="button"
                    onClick={() => setScannerFilterOpen(true)}
                    className="flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 text-sm transition"
                >
                    <ScanLine size={16} /> Scan to find
                </button>

                {hasFilters && (
                    <button
                        onClick={() => {
                            setSearch("");
                            setFilterStatus("");
                        }}
                        className="text-sm text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 px-2"
                    >
                        Clear
                    </button>
                )}
            </div>

            <div className={T.tableWrap}>
                {loading ? (
                    <TableLoading />
                ) : filtered.length === 0 ? (
                    <TableEmpty
                        icon={Package}
                        title={hasFilters ? "No products match" : "No products yet"}
                        hint={hasFilters
                            ? "Try clearing your search or filters."
                            : "Add your first product to get started."}
                    />
                ) : (
                    <div className="overflow-x-auto">
                        <table className={T.table}>
                            <thead className={T.thead}>
                                <tr>
                                    <th className={T.th}>Name</th>
                                    <th className={T.th}>SKU</th>
                                    <th className={T.thRight}>Stock</th>
                                    <th className={T.thRight}>Buy</th>
                                    <th className={T.thRight}>Sell</th>
                                    <th className={T.thRight}>Actions</th>
                                </tr>
                            </thead>
                            <tbody className={T.tbody}>
                                {filtered.map((p) => (
                                    <tr key={p.id} className={T.tr}>
                                        <td className="px-4 py-3 font-medium text-slate-900 dark:text-white">
                                            {p.name}
                                        </td>
                                        <td className={T.tdMono}>{p.sku || "—"}</td>
                                        <td className={T.tdRight + " font-medium"}>
                                            {Number(p.stock ?? 0).toFixed(0)}
                                        </td>
                                        <td className={T.tdRight + " text-slate-600 dark:text-slate-400"}>
                                            {fmtCurrency(p.purchasePrice)}
                                        </td>
                                        <td className={T.tdRight + " font-medium text-slate-900 dark:text-white"}>
                                            {fmtCurrency(p.sellingPrice)}
                                        </td>
                                        <td className={T.tdRight}>
                                            <div className="flex justify-end gap-1">
                                                <button
                                                    onClick={() => openEdit(p)}
                                                    className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                                                >
                                                    <Pencil size={15} />
                                                </button>
                                                <button
                                                    onClick={() => setDeleteTarget(p)}
                                                    className="w-8 h-8 rounded-lg flex items-center justify-center text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 transition"
                                                >
                                                    <Trash2 size={15} />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {modalOpen && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 overflow-y-auto">
                    <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-lg w-full p-6 border border-slate-200 dark:border-slate-800 my-8">
                        <div className="flex items-center justify-between mb-5">
                            <h3 className="font-semibold text-slate-900 dark:text-white">
                                {editing ? "Edit Product" : "New Product"}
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
                                    className={inputCls}
                                />
                            </label>

                            <label className="block">
                                <span className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                                    SKU
                                </span>
                                <input
                                    type="text"
                                    value={form.sku}
                                    onChange={(e) => setForm({ ...form, sku: e.target.value })}
                                    className={inputCls + " font-mono"}
                                />
                            </label>

                            <div>
                                <span className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                                    Barcode
                                </span>
                                <div className="flex gap-2">
                                    <input
                                        type="text"
                                        value={form.barcode}
                                        onChange={(e) => setForm({ ...form, barcode: e.target.value })}
                                        className={inputCls + " font-mono flex-1"}
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setForm({ ...form, barcode: generateBarcode() })}
                                        className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition flex items-center gap-1 text-sm"
                                    >
                                        <RefreshCw size={14} /> Generate
                                    </button>
                                </div>
                            </div>

                            <div className="grid grid-cols-3 gap-4">
                                <label className="block">
                                    <span className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                                        Purchase Price <span className="text-red-500">*</span>
                                    </span>
                                    <input
                                        type="number"
                                        step="0.01"
                                        min="0"
                                        value={form.purchasePrice}
                                        onChange={(e) => setForm({ ...form, purchasePrice: e.target.value })}
                                        required
                                        className={inputCls}
                                    />
                                </label>
                                <label className="block">
                                    <span className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                                        Selling Price <span className="text-red-500">*</span>
                                    </span>
                                    <input
                                        type="number"
                                        step="0.01"
                                        min="0"
                                        value={form.sellingPrice}
                                        onChange={(e) => setForm({ ...form, sellingPrice: e.target.value })}
                                        required
                                        className={inputCls}
                                    />
                                </label>
                                <label className="block">
                                    <span className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                                        Stock <span className="text-red-500">*</span>
                                    </span>
                                    <input
                                        type="number"
                                        step="1"
                                        min="0"
                                        value={form.stock}
                                        onChange={(e) => setForm({ ...form, stock: e.target.value })}
                                        required
                                        className={inputCls}
                                    />
                                </label>
                            </div>

                            {formError && (
                                <div className="flex items-start gap-2 bg-red-50 text-red-700 text-sm rounded-lg px-3 py-2">
                                    <AlertCircle size={14} />
                                    <span>{formError}</span>
                                </div>
                            )}

                            <div className="flex justify-end gap-3 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setModalOpen(false)}
                                    className="px-4 py-2 rounded-lg text-sm text-slate-700 hover:bg-slate-100 transition"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={saving}
                                    className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold bg-emerald-600 text-white hover:bg-emerald-700 transition"
                                >
                                    {saving && <Loader2 className="animate-spin" size={14} />}
                                    {editing ? "Save" : "Create"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            <ConfirmDialog
                open={!!deleteTarget}
                title="Delete product?"
                message={deleteTarget ? `Are you sure you want to delete "${deleteTarget.name}"?` : ""}
                confirmLabel="Delete"
                loading={deleting}
                onCancel={() => setDeleteTarget(null)}
                onConfirm={confirmDelete}
            />

            <BarcodeScanner
                open={scannerFilterOpen}
                onDetected={handleScannerFromFilter}
                onClose={() => setScannerFilterOpen(false)}
            />
        </div>
    );
}

const inputCls = "w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-300 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm";