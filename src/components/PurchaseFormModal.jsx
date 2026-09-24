import { useEffect, useMemo, useState } from "react";
import { X, Plus, Trash2, Loader2, AlertCircle } from "lucide-react";
import { suppliersService } from "../services/suppliersService";
import { productsService } from "../services/productsService";
import { purchasesService } from "../services/purchasesService";

const inputCls =
    "w-full px-3 py-2 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-300 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm";

function emptyLine() {
    return { productId: "", quantity: "", unitCost: "", expiryDate: "" };
}

export default function PurchaseFormModal({ open, editing, onClose, onSaved }) {
    const [suppliers, setSuppliers] = useState([]);
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);

    const [supplierId, setSupplierId] = useState("");
    const [discount, setDiscount] = useState(0);
    const [tax, setTax] = useState(0);
    const [notes, setNotes] = useState("");
    const [items, setItems] = useState([emptyLine()]);
    const [error, setError] = useState("");
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        if (!open) return;
        setError("");
        setLoading(true);

        async function load() {
            try {
                const [sups, prods] = await Promise.all([
                    suppliersService.getAll(),
                    productsService.getAll(),
                ]);
                setSuppliers(sups);
                setProducts(prods);
            } catch (err) {
                setError("Could not load form data.");
            } finally {
                setLoading(false);
            }
        }
        load();

        if (editing) {
            setSupplierId(editing.supplierId);
            setDiscount(editing.discount);
            setTax(editing.tax);
            setNotes(editing.notes || "");
            setItems(
                editing.items.length > 0
                    ? editing.items.map((i) => ({
                          productId: i.productId,
                          quantity: i.quantity,
                          unitCost: i.unitCost,
                          expiryDate: i.expiryDate
                              ? new Date(i.expiryDate).toISOString().slice(0, 10)
                              : "",
                      }))
                    : [emptyLine()]
            );
        } else {
            setSupplierId("");
            setDiscount(0);
            setTax(0);
            setNotes("");
            setItems([emptyLine()]);
        }
    }, [open, editing]);

    function updateLine(index, field, value) {
        setItems((arr) =>
            arr.map((l, i) => (i === index ? { ...l, [field]: value } : l))
        );
    }

    function addLine() {
        setItems((arr) => [...arr, emptyLine()]);
    }

    function removeLine(index) {
        setItems((arr) => arr.filter((_, i) => i !== index));
    }

    // Auto-fill unit cost from product's purchase price
    function handleProductChange(index, productId) {
        const p = products.find((x) => String(x.id) === String(productId));
        setItems((arr) =>
            arr.map((l, i) =>
                i === index
                    ? {
                          ...l,
                          productId,
                          unitCost:
                              l.unitCost === "" && p ? p.purchasePrice : l.unitCost,
                      }
                    : l
            )
        );
    }

    const totals = useMemo(() => {
        let subTotal = 0;
        for (const l of items) {
            const q = Number(l.quantity) || 0;
            const c = Number(l.unitCost) || 0;
            subTotal += q * c;
        }
        const d = Number(discount) || 0;
        const t = Number(tax) || 0;
        return {
            subTotal,
            discount: d,
            tax: t,
            total: subTotal - d + t,
        };
    }, [items, discount, tax]);

    async function save(e) {
        e.preventDefault();
        setError("");

        if (!supplierId) {
            setError("Please choose a supplier.");
            return;
        }
        if (items.length === 0) {
            setError("At least one item is required.");
            return;
        }
        for (const l of items) {
            if (!l.productId) {
                setError("Please choose a product for every line.");
                return;
            }
            if (!l.quantity || Number(l.quantity) <= 0) {
                setError("Each line must have a quantity greater than 0.");
                return;
            }
            if (l.unitCost === "" || Number(l.unitCost) < 0) {
                setError("Each line must have a valid unit cost.");
                return;
            }
        }

        const payload = {
            supplierId: Number(supplierId),
            discount: Number(discount) || 0,
            tax: Number(tax) || 0,
            notes: notes.trim() || null,
            items: items.map((l) => ({
                productId: Number(l.productId),
                quantity: Number(l.quantity),
                unitCost: Number(l.unitCost),
                expiryDate: l.expiryDate
                    ? new Date(l.expiryDate).toISOString()
                    : null,
            })),
        };

        setSaving(true);
        try {
            if (editing) {
                await purchasesService.update(editing.id, payload);
            } else {
                await purchasesService.create(payload);
            }
            onSaved(editing ? "Purchase updated." : "Purchase created.");
        } catch (err) {
            setError(
                err?.response?.data?.message ||
                err?.message ||
                "Could not save purchase."
            );
        } finally {
            setSaving(false);
        }
    }

    if (!open) return null;

    return (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 overflow-y-auto">
            <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-4xl w-full p-6 border border-slate-200 dark:border-slate-800 my-8">
                <div className="flex items-center justify-between mb-5">
                    <h3 className="font-semibold text-slate-900 dark:text-white">
                        {editing ? `Edit ${editing.purchaseNumber}` : "New Purchase Order"}
                    </h3>
                    <button
                        type="button"
                        onClick={onClose}
                        className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                    >
                        <X size={16} />
                    </button>
                </div>

                {loading ? (
                    <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400 py-8">
                        <Loader2 className="animate-spin" size={18} /> Loading...
                    </div>
                ) : (
                    <form onSubmit={save} className="space-y-5">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <label className="block">
                                <span className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                                    Supplier <span className="text-red-500">*</span>
                                </span>
                                <select
                                    value={supplierId}
                                    onChange={(e) => setSupplierId(e.target.value)}
                                    required
                                    className={inputCls}
                                >
                                    <option value="">— Select —</option>
                                    {suppliers.map((s) => (
                                        <option key={s.id} value={s.id}>{s.name}</option>
                                    ))}
                                </select>
                            </label>
                            <label className="block">
                                <span className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                                    Notes
                                </span>
                                <input
                                    type="text"
                                    value={notes}
                                    onChange={(e) => setNotes(e.target.value)}
                                    className={inputCls}
                                    placeholder="Optional"
                                />
                            </label>
                        </div>

                        {/* Line items */}
                        <div>
                            <div className="flex items-center justify-between mb-2">
                                <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                                    Items
                                </span>
                                <button
                                    type="button"
                                    onClick={addLine}
                                    className="flex items-center gap-1 text-xs font-medium px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 transition"
                                >
                                    <Plus size={12} /> Add line
                                </button>
                            </div>

                            <div className="space-y-2">
                                {items.map((line, idx) => (
                                    <div
                                        key={idx}
                                        className="grid grid-cols-12 gap-2 items-start bg-slate-50 dark:bg-slate-800/40 rounded-lg p-2"
                                    >
                                        <div className="col-span-12 sm:col-span-4">
                                            <select
                                                value={line.productId}
                                                onChange={(e) => handleProductChange(idx, e.target.value)}
                                                className={inputCls}
                                            >
                                                <option value="">— Product —</option>
                                                {products.map((p) => (
                                                    <option key={p.id} value={p.id}>
                                                        {p.name} {p.sku ? `(${p.sku})` : ""}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>
                                        <div className="col-span-4 sm:col-span-2">
                                            <input
                                                type="number"
                                                step="0.001"
                                                min="0"
                                                placeholder="Qty"
                                                value={line.quantity}
                                                onChange={(e) => updateLine(idx, "quantity", e.target.value)}
                                                className={inputCls}
                                            />
                                        </div>
                                        <div className="col-span-4 sm:col-span-2">
                                            <input
                                                type="number"
                                                step="0.01"
                                                min="0"
                                                placeholder="Unit cost"
                                                value={line.unitCost}
                                                onChange={(e) => updateLine(idx, "unitCost", e.target.value)}
                                                className={inputCls}
                                            />
                                        </div>
                                        <div className="col-span-12 sm:col-span-3">
                                            <input
                                                type="date"
                                                value={line.expiryDate}
                                                onChange={(e) => updateLine(idx, "expiryDate", e.target.value)}
                                                className={inputCls}
                                                title="Optional expiry date"
                                            />
                                        </div>
                                        <div className="col-span-12 sm:col-span-1 flex items-center justify-end sm:justify-center">
                                            <button
                                                type="button"
                                                onClick={() => removeLine(idx)}
                                                disabled={items.length === 1}
                                                className="w-8 h-8 rounded-lg flex items-center justify-center text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 transition disabled:opacity-30"
                                                title="Remove line"
                                            >
                                                <Trash2 size={14} />
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Discount / Tax */}
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                            <label className="block">
                                <span className="block text-xs text-slate-500 dark:text-slate-400 mb-1">Discount</span>
                                <input
                                    type="number"
                                    step="0.01"
                                    min="0"
                                    value={discount}
                                    onChange={(e) => setDiscount(e.target.value)}
                                    className={inputCls}
                                />
                            </label>
                            <label className="block">
                                <span className="block text-xs text-slate-500 dark:text-slate-400 mb-1">Tax</span>
                                <input
                                    type="number"
                                    step="0.01"
                                    min="0"
                                    value={tax}
                                    onChange={(e) => setTax(e.target.value)}
                                    className={inputCls}
                                />
                            </label>
                        </div>

                        {/* Totals */}
                        <div className="bg-slate-50 dark:bg-slate-800/50 rounded-xl p-4">
                            <div className="flex justify-between text-sm text-slate-600 dark:text-slate-400">
                                <span>Subtotal</span>
                                <span className="font-mono">Br {totals.subTotal.toFixed(2)}</span>
                            </div>
                            <div className="flex justify-between text-sm text-slate-600 dark:text-slate-400 mt-1">
                                <span>Discount</span>
                                <span className="font-mono">- Br {totals.discount.toFixed(2)}</span>
                            </div>
                            <div className="flex justify-between text-sm text-slate-600 dark:text-slate-400 mt-1">
                                <span>Tax</span>
                                <span className="font-mono">+ Br {totals.tax.toFixed(2)}</span>
                            </div>
                            <div className="flex justify-between text-base font-bold text-slate-900 dark:text-white mt-2 pt-2 border-t border-slate-200 dark:border-slate-700">
                                <span>Total</span>
                                <span className="font-mono">Br {totals.total.toFixed(2)}</span>
                            </div>
                        </div>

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
                                {editing ? "Save Changes" : "Create Draft"}
                            </button>
                        </div>
                    </form>
                )}
            </div>
        </div>
    );
}