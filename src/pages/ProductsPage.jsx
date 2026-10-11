import { useEffect, useMemo, useState } from "react";
import {
    Plus, Pencil, Trash2, Loader2, AlertCircle, CheckCircle2,
    Package, X, Search, ScanLine, RefreshCw, Camera,
} from "lucide-react";
import { productsService } from "../services/productsService";
import { categoriesService } from "../services/categoriesService";
import { unitsService } from "../services/unitsService";
import { brandsService } from "../services/brandsService";
import { inventoryService } from "../services/inventoryService";
import ConfirmDialog from "../components/ConfirmDialog";
import BarcodeDisplay from "../components/BarcodeDisplay";
import BarcodeScanner from "../components/BarcodeScanner";

const emptyForm = {
    name: "",
    sku: "",
    barcode: "",
    purchasePrice: 0,
    sellingPrice: 0,
    isActive: true,
    categoryId: "",
    unitId: "",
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

        async function safe(promise, fallback) {
            try { return await promise; }
            catch { return fallback; }
        }

        try {
            const [products, cats, us, brs, inv] = await Promise.all([
                productsService.getAll(),
                categoriesService.getAll(),
                unitsService.getAll(),
                brandsService.getAll(),
                safe(inventoryService.getAll(), []),
            ]);
            setItems(products);
            setCategories(cats);
            setUnits(us);
            setBrands(brs);

            const map = {};
            for (const row of inv) map[row.productId] = row;
            setInventoryMap(map);
        } catch (err) {
            setError(err?.response?.data?.message || "Could not load products.");
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => { loadAll(); }, []);

    function openCreate() {
        setEditing(null);
        setForm({
            ...emptyForm,
            categoryId: categories[0]?.id || "",
            unitId: units[0]?.id || "",
            brandId: "",
        });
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
            isActive: item.isActive,
            categoryId: item.categoryId,
            unitId: item.unitId,
            brandId: item.brandId || "",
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
            isActive: form.isActive,
            categoryId: Number(form.categoryId),
            unitId: Number(form.unitId),
            brandId: form.brandId ? Number(form.brandId) : null,
        };

        try {
            if (editing) {
                await productsService.update(editing.id, payload);
                flash("Product updated.");
            } else {
                await productsService.create(payload);
                flash("Product created.");
            }
            setModalOpen(false);
            await loadAll();
        } catch (err) {
            setFormError(
                err?.response?.data?.message ||
                err?.message ||
                "Could not save product."
            );
        } finally {
            setSaving(false);
        }
    }

    async function confirmDelete() {
        if (!deleteTarget) return;
        setDeleting(true);
        try {
            await productsService.remove(deleteTarget.id);
            setDeleteTarget(null);
            flash("Product deleted.");
            await loadAll();
        } catch (err) {
            setError(
                err?.response?.data?.message ||
                "Could not delete product."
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
            if (filterCategory && String(p.categoryId) !== filterCategory) return false;
            if (filterBrand) {
                if (filterBrand === "none") {
                    if (p.brandId) return false;
                } else if (String(p.brandId) !== filterBrand) return false;
            }
            if (filterStatus === "active" && !p.isActive) return false;
            if (filterStatus === "inactive" && p.isActive) return false;
            return true;
        });
    }, [items, search, filterCategory, filterBrand, filterStatus]);

    const hasFilters = search || filterCategory || filterBrand || filterStatus;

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
                    title="Scan a barcode to find a product"
                >
                    <ScanLine size={16} /> Scan to find
                </button>

                <select
                    value={filterCategory}
                    onChange={(e) => setFilterCategory(e.target.value)}
                    className={selectCls}
                >
                    <option value="">All categories</option>
                    {categories.map((c) => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                </select>

                <select
                    value={filterBrand}
                    onChange={(e) => setFilterBrand(e.target.value)}
                    className={selectCls}
                >
                    <option value="">All brands</option>
                    <option value="none">No brand</option>
                    {brands.map((b) => (
                        <option key={b.id} value={b.id}>{b.name}</option>
                    ))}
                </select>

                <select
                    value={filterStatus}
                    onChange={(e) => setFilterStatus(e.target.value)}
                    className={selectCls}
                >
                    <option value="">All status</option>
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                </select>

                {hasFilters && (
                    <button
                        onClick={() => {
                            setSearch("");
                            setFilterCategory("");
                            setFilterBrand("");
                            setFilterStatus("");
                        }}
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
                            <Package size={22} />
                        </div>
                        <p className="text-sm text-slate-500 dark:text-slate-400">
                            {hasFilters ? "No products match your filters." : "No products yet."}
                        </p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead className="bg-slate-50 dark:bg-slate-800/50 text-xs uppercase text-slate-500 dark:text-slate-400">
                                <tr>
                                    <th className="text-left px-4 py-3 font-medium">Name</th>
                                    <th className="text-left px-4 py-3 font-medium">SKU</th>
                                    <th className="text-left px-4 py-3 font-medium">Category</th>
                                    <th className="text-left px-4 py-3 font-medium">Brand</th>
                                    <th className="text-center px-4 py-3 font-medium">Stock</th>
                                    <th className="text-right px-4 py-3 font-medium">Buy</th>
                                    <th className="text-right px-4 py-3 font-medium">Sell</th>
                                    <th className="text-center px-4 py-3 font-medium">Status</th>
                                    <th className="text-right px-4 py-3 font-medium">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                                {filtered.map((p) => (
                                    <tr key={p.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                                        <td className="px-4 py-3">
                                            <div className="font-medium text-slate-900 dark:text-white">
                                                {p.name}
                                            </div>
                                            {p.unitSymbol && (
                                                <div className="text-xs text-slate-500 dark:text-slate-400">
                                                    per {p.unitSymbol}
                                                </div>
                                            )}
                                        </td>
                                        <td className="px-4 py-3 font-mono text-slate-600 dark:text-slate-400">
                                            {p.sku || "—"}
                                        </td>
                                        <td className="px-4 py-3 text-slate-600 dark:text-slate-400">
                                            {p.category}
                                        </td>
                                        <td className="px-4 py-3 text-slate-600 dark:text-slate-400">
                                            {p.brand || "—"}
                                        </td>
                                        <td className="px-4 py-3">
                                            <StockCell
                                                qty={inventoryMap[p.id]?.quantityOnHand}
                                                unitSymbol={p.unitSymbol}
                                                stockStatus={inventoryMap[p.id]?.stockStatus}
                                                expiryStatus={inventoryMap[p.id]?.expiryStatus}
                                                nearestExpiry={inventoryMap[p.id]?.nearestExpiry}
                                            />
                                        </td>
                                        <td className="px-4 py-3 text-right text-slate-600 dark:text-slate-400">
                                            {fmtCurrency(p.purchasePrice)}
                                        </td>
                                        <td className="px-4 py-3 text-right font-medium text-slate-900 dark:text-white">
                                            {fmtCurrency(p.sellingPrice)}
                                        </td>
                                        <td className="px-4 py-3 text-center">
                                            {p.isActive ? (
                                                <span className="inline-block text-[10px] uppercase font-semibold px-2 py-0.5 rounded bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400">
                                                    Active
                                                </span>
                                            ) : (
                                                <span className="inline-block text-[10px] uppercase font-semibold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
                                                    Inactive
                                                </span>
                                            )}
                                        </td>
                                        <td className="px-4 py-3">
                                            <div className="flex justify-end gap-1">
                                                <button
                                                    onClick={() => openEdit(p)}
                                                    className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                                                    title="Edit"
                                                >
                                                    <Pencil size={15} />
                                                </button>
                                                <button
                                                    onClick={() => setDeleteTarget(p)}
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
                    </div>
                )}
            </div>

            {modalOpen && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 overflow-y-auto">
                    <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-2xl w-full p-6 border border-slate-200 dark:border-slate-800 my-8">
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
                                    placeholder="e.g. CC-500"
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
                                        placeholder="e.g. 1000000000001"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setForm({ ...form, barcode: generateBarcode() })}
                                        title="Generate random barcode"
                                        className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition flex items-center gap-1 text-sm"
                                    >
                                        <RefreshCw size={14} /> Generate
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setScannerModalOpen(true)}
                                        title="Scan with camera"
                                        className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition flex items-center gap-1 text-sm"
                                    >
                                        <Camera size={14} /> Scan
                                    </button>
                                </div>
                                {form.barcode && (
                                    <div className="mt-3 flex justify-center bg-slate-50 dark:bg-slate-800 rounded-lg py-3 px-4">
                                        <BarcodeDisplay value={form.barcode} />
                                    </div>
                                )}
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <label className="block">
                                    <span className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                                        Category <span className="text-red-500">*</span>
                                    </span>
                                    <select
                                        value={form.categoryId}
                                        onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
                                        required
                                        className={inputCls}
                                    >
                                        <option value="">— Select —</option>
                                        {categories.map((c) => (
                                            <option key={c.id} value={c.id}>{c.name}</option>
                                        ))}
                                    </select>
                                </label>
                                <label className="block">
                                    <span className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                                        Unit <span className="text-red-500">*</span>
                                    </span>
                                    <select
                                        value={form.unitId}
                                        onChange={(e) => setForm({ ...form, unitId: e.target.value })}
                                        required
                                        className={inputCls}
                                    >
                                        <option value="">— Select —</option>
                                        {units.map((u) => (
                                            <option key={u.id} value={u.id}>{u.name} ({u.symbol})</option>
                                        ))}
                                    </select>
                                </label>
                            </div>

                            <label className="block">
                                <span className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                                    Brand
                                </span>
                                <select
                                    value={form.brandId}
                                    onChange={(e) => setForm({ ...form, brandId: e.target.value })}
                                    className={inputCls}
                                >
                                    <option value="">— No brand —</option>
                                    {brands.map((b) => (
                                        <option key={b.id} value={b.id}>{b.name}</option>
                                    ))}
                                </select>
                            </label>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
                            </div>

                            <label className="flex items-center gap-3 cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={form.isActive}
                                    onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                                    className="w-4 h-4 rounded accent-emerald-600"
                                />
                                <span className="text-sm text-slate-700 dark:text-slate-300">
                                    Active (visible in the catalog)
                                </span>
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
                title="Delete product?"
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

            <BarcodeScanner
                open={scannerModalOpen}
                onDetected={handleScannerFromModal}
                onClose={() => setScannerModalOpen(false)}
            />

            <BarcodeScanner
                open={scannerFilterOpen}
                onDetected={handleScannerFromFilter}
                onClose={() => setScannerFilterOpen(false)}
            />
        </div>
    );
}

const inputCls =
    "w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-300 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm";

const selectCls =
    "px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-300 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm";

function StockCell({ qty, unitSymbol, stockStatus, expiryStatus, nearestExpiry }) {
    const stockColors = {
        ok: "text-slate-900 dark:text-white",
        low: "text-amber-600 dark:text-amber-400 font-semibold",
        out: "text-red-600 dark:text-red-400 font-semibold",
    };
    const dotColors = {
        none: "bg-slate-300 dark:bg-slate-600",
        ok: "bg-emerald-500",
        warning: "bg-amber-500",
        critical: "bg-orange-500",
        expired: "bg-red-500",
    };

    if (qty == null) {
        return <span className="text-xs text-slate-400">—</span>;
    }

    const num = Number(qty);
    const display = Number.isInteger(num)
        ? String(num)
        : num.toFixed(3).replace(/\.?0+$/, "");

    return (
        <div className="flex items-center gap-2">
            <span className={`w-2 h-2 rounded-full shrink-0 ${dotColors[expiryStatus] || dotColors.none}`} />
            <div>
                <div className={`text-sm ${stockColors[stockStatus] || stockColors.ok}`}>
                    {display} <span className="text-slate-500 dark:text-slate-400 text-xs">{unitSymbol}</span>
                </div>
                {nearestExpiry && (
                    <div className="text-[10px] text-slate-500 dark:text-slate-400">
                        exp {new Date(nearestExpiry).toLocaleDateString(undefined, { month: "short", day: "numeric" })}
                    </div>
                )}
            </div>
        </div>
    );
}