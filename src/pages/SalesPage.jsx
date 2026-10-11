import { useEffect, useMemo, useState } from "react";
import {
    Search, ScanLine, ShoppingCart, User as UserIcon,
    Trash2, Plus, Minus, Receipt, Loader2, Package, X,
} from "lucide-react";
import { categoriesService } from "../services/categoriesService";
import { productsService } from "../services/productsService";
import { inventoryService } from "../services/inventoryService";
import { settingsService } from "../services/settingsService";
import BarcodeScanner from "../components/BarcodeScanner";
import CheckoutModal from "../components/CheckoutModal";

const expiryDot = {
    none: "bg-slate-300 dark:bg-slate-600",
    ok: "bg-emerald-500",
    warning: "bg-amber-500",
    critical: "bg-orange-500",
    expired: "bg-red-500",
};

function fmt(n) {
    return Number(n || 0).toFixed(2);
}

function fmtQty(n) {
    const v = Number(n) || 0;
    return Number.isInteger(v) ? String(v) : v.toFixed(3).replace(/\.?0+$/, "");
}

export default function SalesPage() {
    const [categories, setCategories] = useState([]);
    const [products, setProducts] = useState([]);
    const [inventoryMap, setInventoryMap] = useState({});
    const [settings, setSettings] = useState(null);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [search, setSearch] = useState("");
    const [activeCategory, setActiveCategory] = useState("");

    const [cart, setCart] = useState([]);
    const [discount, setDiscount] = useState(0);

    const [scannerOpen, setScannerOpen] = useState(false);
    const [toast, setToast] = useState("");
    const [checkoutOpen, setCheckoutOpen] = useState(false);

    // Cart drawer for mobile
    const [cartOpen, setCartOpen] = useState(false);

        useEffect(() => {
        let cancelled = false;

        async function safe(promise, fallback) {
            try { return await promise; }
            catch { return fallback; }
        }

        async function load() {
            const [cats, prods, inv, s] = await Promise.all([
                safe(categoriesService.getAll(), []),
                safe(productsService.getAll(), []),
                safe(inventoryService.getAll(), []),
                safe(settingsService.get(), null),
            ]);

            if (cancelled) return;

            setCategories(cats);
            setProducts(prods.filter((p) => p.isActive));

            const map = {};
            for (const row of inv) map[row.productId] = row;
            setInventoryMap(map);

            // Fall back to a sane default so totals still compute if settings can't be read
            setSettings(
                s ?? {
                    taxEnabled: false,
                    taxRate: 0,
                    taxInclusive: false,
                    currencySymbol: "Br",
                }
            );

            setLoading(false);
        }

        load();
        return () => { cancelled = true; };
    }, []);

    function flash(msg) {
        setToast(msg);
        setTimeout(() => setToast(""), 2500);
    }

    /* ===== Cart operations ===== */

    function addToCart(product) {
        const inv = inventoryMap[product.id];
        const stock = Number(inv?.quantityOnHand ?? 0);
        if (stock <= 0) {
            flash(`${product.name} is out of stock.`);
            return;
        }

        setCart((c) => {
            const existing = c.find((l) => l.productId === product.id);
            if (existing) {
                if (existing.qty >= stock) {
                    flash(`Only ${fmtQty(stock)} in stock.`);
                    return c;
                }
                return c.map((l) =>
                    l.productId === product.id ? { ...l, qty: l.qty + 1 } : l
                );
            }
            return [
                ...c,
                {
                    productId: product.id,
                    name: product.name,
                    sku: product.sku,
                    unitSymbol: product.unitSymbol,
                    unitPrice: Number(product.sellingPrice) || 0,
                    qty: 1,
                    stock,
                },
            ];
        });
    }

    function setQty(productId, qty) {
        setCart((c) =>
            c.map((l) => {
                if (l.productId !== productId) return l;
                const next = Math.max(1, Math.min(qty, l.stock));
                return { ...l, qty: next };
            })
        );
    }

    function removeLine(productId) {
        setCart((c) => c.filter((l) => l.productId !== productId));
    }

    function clearCart() {
        setCart([]);
        setDiscount(0);
    }

    /* ===== Filtering ===== */

    const filtered = useMemo(() => {
        const q = search.toLowerCase().trim();
        return products.filter((p) => {
            if (activeCategory && String(p.categoryId) !== activeCategory) return false;
            if (!q) return true;
            const hay = `${p.name} ${p.sku || ""} ${p.barcode || ""}`.toLowerCase();
            return hay.includes(q);
        });
    }, [products, activeCategory, search]);

    /* ===== Totals ===== */

    const totals = useMemo(() => {
        const subTotal = cart.reduce((s, l) => s + l.qty * l.unitPrice, 0);
        const disc = Math.min(Number(discount) || 0, subTotal);
        const taxable = subTotal - disc;

        const taxEnabled = !!settings?.taxEnabled;
        const rate = Number(settings?.taxRate) || 0;
        const inclusive = !!settings?.taxInclusive;

        let tax = 0;
        let total = taxable;

        if (taxEnabled && rate > 0) {
            if (inclusive) {
                tax = taxable - taxable / (1 + rate / 100);
                total = taxable;
            } else {
                tax = taxable * (rate / 100);
                total = taxable + tax;
            }
        }

        return { subTotal, discount: disc, tax, total };
    }, [cart, discount, settings]);

    const cartCount = cart.reduce((s, l) => s + l.qty, 0);

    /* ===== Barcode scan ===== */

    function handleScanned(code) {
        const match = products.find((p) => p.barcode === code);
        if (!match) {
            flash(`No product matches barcode ${code}`);
            return;
        }
        addToCart(match);
        flash(`Added: ${match.name}`);
    }
    function handleCheckoutSuccess(sale) {
        flash(`Sale ${sale.saleNumber} completed.`);
        clearCart();
        // Reload inventory so stock levels are fresh
        inventoryService.getAll().then((inv) => {
            const map = {};
            for (const row of inv) map[row.productId] = row;
            setInventoryMap(map);
        }).catch(() => {});
    }
    /* ===== Render ===== */

    return (
        <div className="h-[calc(100vh-7rem)] lg:h-[calc(100vh-7rem)] flex gap-4 relative">
            {/* ============ LEFT: Product Browser ============ */}
            <div className="flex-1 flex flex-col min-w-0 gap-3">
                {/* Search + scan */}
                <div className="flex gap-2">
                    <div className="relative flex-1">
                        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search products..."
                            autoFocus
                            className="w-full pl-9 pr-3 py-2.5 rounded-lg bg-white dark:bg-slate-900 text-slate-900 dark:text-white placeholder-slate-400 border border-slate-300 dark:border-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm"
                        />
                    </div>
                    <button
                        type="button"
                        onClick={() => setScannerOpen(true)}
                        className="flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-800 text-slate-700 dark:text-slate-300 text-sm bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                    >
                        <ScanLine size={16} />
                        <span className="hidden sm:inline">Scan</span>
                    </button>
                </div>

                {/* Category chips */}
                <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1">
                    <CategoryChip
                        label="All"
                        active={activeCategory === ""}
                        onClick={() => setActiveCategory("")}
                    />
                    {categories.map((c) => (
                        <CategoryChip
                            key={c.id}
                            label={c.name}
                            active={String(activeCategory) === String(c.id)}
                            onClick={() => setActiveCategory(String(c.id))}
                        />
                    ))}
                </div>

                {/* Product grid */}
                <div className="flex-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-y-auto p-3 pb-24 lg:pb-3">
                    {loading ? (
                        <div className="h-full flex items-center justify-center text-slate-500 dark:text-slate-400">
                            <Loader2 className="animate-spin mr-2" size={18} /> Loading...
                        </div>
                    ) : filtered.length === 0 ? (
                        <div className="h-full flex items-center justify-center text-center">
                            <div>
                                <div className="w-12 h-12 mx-auto rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400 mb-3">
                                    <Package size={22} />
                                </div>
                                <p className="text-sm text-slate-500 dark:text-slate-400">
                                    {search || activeCategory
                                        ? "No products match."
                                        : "No products available."}
                                </p>
                            </div>
                        </div>
                    ) : (
                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-2">
                            {filtered.map((p) => {
                                const inv = inventoryMap[p.id];
                                const stock = Number(inv?.quantityOnHand ?? 0);
                                const out = stock <= 0;
                                return (
                                    <button
                                        key={p.id}
                                        type="button"
                                        onClick={() => addToCart(p)}
                                        disabled={out}
                                        className={[
                                            "text-left p-3 rounded-xl border transition",
                                            out
                                                ? "border-slate-200 dark:border-slate-800 opacity-50 cursor-not-allowed"
                                                : "border-slate-200 dark:border-slate-800 hover:border-emerald-500 hover:bg-emerald-50 dark:hover:bg-emerald-500/5 cursor-pointer",
                                        ].join(" ")}
                                    >
                                        <div className="flex items-start justify-between gap-1 mb-1">
                                            <span className={`w-2 h-2 rounded-full shrink-0 mt-1 ${expiryDot[inv?.expiryStatus] || expiryDot.none}`} />
                                            <span className={`text-[10px] font-medium px-1.5 py-0.5 rounded ${out ? "bg-red-100 dark:bg-red-500/20 text-red-700 dark:text-red-400" : "bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400"}`}>
                                                {out ? "Out" : `${fmtQty(stock)} ${p.unitSymbol || ""}`}
                                            </span>
                                        </div>
                                        <div className="font-medium text-xs sm:text-sm text-slate-900 dark:text-white line-clamp-2 leading-tight">
                                            {p.name}
                                        </div>
                                        {p.sku && (
                                            <div className="text-[10px] font-mono text-slate-400 mt-0.5 truncate">
                                                {p.sku}
                                            </div>
                                        )}
                                        <div className="mt-2 text-base font-bold text-emerald-600 dark:text-emerald-400">
                                            Br {fmt(p.sellingPrice)}
                                        </div>
                                    </button>
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>

            {/* ============ RIGHT: Cart (desktop) ============ */}
            <div className="hidden lg:flex w-[380px] shrink-0 flex-col bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                <CartPanel
                    cart={cart}
                    totals={totals}
                    discount={discount}
                    setDiscount={setDiscount}
                    setQty={setQty}
                    removeLine={removeLine}
                    clearCart={clearCart}
                    settings={settings}
                    onCheckout={() => setCheckoutOpen(true)}
                />
            </div>

            {/* ============ Mobile: floating cart bar + drawer ============ */}
            {cart.length > 0 && !cartOpen && (
                <button
                    type="button"
                    onClick={() => setCartOpen(true)}
                    className="lg:hidden fixed bottom-4 left-4 right-4 z-40 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl shadow-2xl px-4 py-3 flex items-center justify-between transition"
                >
                    <div className="flex items-center gap-3">
                        <div className="relative">
                            <ShoppingCart size={20} />
                            <span className="absolute -top-2 -right-2 bg-white text-emerald-700 text-[10px] font-bold rounded-full w-5 h-5 flex items-center justify-center">
                                {cartCount}
                            </span>
                        </div>
                        <span className="font-semibold text-sm">View cart</span>
                    </div>
                    <span className="font-bold font-mono">Br {fmt(totals.total)}</span>
                </button>
            )}

            {cartOpen && (
                <div className="lg:hidden fixed inset-0 z-50 flex flex-col">
                    <div className="absolute inset-0 bg-black/50" onClick={() => setCartOpen(false)} />
                    <div className="relative mt-auto bg-white dark:bg-slate-900 rounded-t-2xl shadow-2xl max-h-[90vh] flex flex-col">
                        {/* Header with drag handle */}
                        <div className="pt-2 pb-1 flex flex-col items-center shrink-0">
                            <div className="w-10 h-1 rounded-full bg-slate-300 dark:bg-slate-700" />
                        </div>
                        <div className="px-4 pb-2 flex items-center justify-between border-b border-slate-200 dark:border-slate-800 shrink-0">
                            <div className="flex items-center gap-2">
                                <ShoppingCart size={18} className="text-emerald-600 dark:text-emerald-400" />
                                <h3 className="font-semibold text-slate-900 dark:text-white">
                                    Cart ({cartCount})
                                </h3>
                            </div>
                            <button
                                onClick={() => setCartOpen(false)}
                                className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                            >
                                <X size={16} />
                            </button>
                        </div>
                        <div className="flex-1 min-h-0 flex flex-col">
                            <CartPanel
                                cart={cart}
                                totals={totals}
                                discount={discount}
                                setDiscount={setDiscount}
                                setQty={setQty}
                                removeLine={removeLine}
                                clearCart={clearCart}
                                settings={settings}
                            />
                        </div>
                    </div>
                </div>
            )}

            {/* Toast */}
            {toast && (
                <div className="fixed bottom-24 lg:bottom-6 left-1/2 -translate-x-1/2 bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-sm font-medium px-4 py-2.5 rounded-lg shadow-2xl z-[60] max-w-[90vw] text-center">
                    {toast}
                </div>
            )}

            {error && (
                <div className="fixed bottom-24 lg:bottom-6 right-6 bg-red-600 text-white text-sm px-4 py-2.5 rounded-lg shadow-2xl z-[60]">
                    {error}
                </div>
            )}

            <BarcodeScanner
                open={scannerOpen}
                onDetected={handleScanned}
                onClose={() => setScannerOpen(false)}
            />

            <CheckoutModal
                open={checkoutOpen}
                cart={cart}
                totals={totals}
                discount={Number(discount) || 0}
                settings={settings}
                onClose={() => setCheckoutOpen(false)}
                onSuccess={handleCheckoutSuccess}
            />
        </div>
    );
}

/* ============ Reusable Cart Panel (shared desktop + mobile) ============ */

function CartPanel({
    cart,
    totals,
    discount,
    setDiscount,
    setQty,
    removeLine,
    clearCart,
    settings,
    onCheckout,
}) {
    return (
        <>
            {/* Customer */}
            <div className="p-3 border-b border-slate-200 dark:border-slate-800 shrink-0">
                <button
                    type="button"
                    disabled
                    className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400 text-sm border border-slate-200 dark:border-slate-700 cursor-not-allowed"
                >
                    <div className="flex items-center gap-2">
                        <UserIcon size={14} />
                        <span>Walk-in customer</span>
                    </div>
                    <span className="text-[10px] uppercase font-semibold text-slate-400">
                        Change
                    </span>
                </button>
            </div>

            {/* Items */}
            <div className="flex-1 min-h-0 overflow-y-auto p-3 space-y-2">
                {cart.length === 0 ? (
                    <div className="h-full flex items-center justify-center text-center">
                        <div>
                            <div className="w-12 h-12 mx-auto rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400 mb-3">
                                <ShoppingCart size={22} />
                            </div>
                            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                                Cart is empty
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                                Scan or click a product to add it.
                            </p>
                        </div>
                    </div>
                ) : (
                    cart.map((l) => (
                        <div
                            key={l.productId}
                            className="border border-slate-200 dark:border-slate-800 rounded-lg p-2.5"
                        >
                            <div className="flex items-start justify-between gap-2 mb-2">
                                <div className="min-w-0 flex-1">
                                    <div className="text-sm font-medium text-slate-900 dark:text-white truncate">
                                        {l.name}
                                    </div>
                                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                                        Br {fmt(l.unitPrice)} × {fmtQty(l.qty)} {l.unitSymbol}
                                    </div>
                                </div>
                                <button
                                    onClick={() => removeLine(l.productId)}
                                    className="w-6 h-6 rounded flex items-center justify-center text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 transition shrink-0"
                                    title="Remove"
                                >
                                    <X size={13} />
                                </button>
                            </div>
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-1">
                                    <button
                                        onClick={() => setQty(l.productId, l.qty - 1)}
                                        disabled={l.qty <= 1}
                                        className="w-7 h-7 rounded-lg border border-slate-300 dark:border-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 transition"
                                    >
                                        <Minus size={12} />
                                    </button>
                                    <input
                                        type="number"
                                        min="1"
                                        max={l.stock}
                                        value={l.qty}
                                        onChange={(e) => setQty(l.productId, parseInt(e.target.value, 10) || 1)}
                                        className="w-14 text-center text-sm font-mono px-1 py-1 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                                    />
                                    <button
                                        onClick={() => setQty(l.productId, l.qty + 1)}
                                        disabled={l.qty >= l.stock}
                                        className="w-7 h-7 rounded-lg border border-slate-300 dark:border-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 transition"
                                    >
                                        <Plus size={12} />
                                    </button>
                                </div>
                                <div className="text-sm font-bold text-slate-900 dark:text-white font-mono">
                                    Br {fmt(l.qty * l.unitPrice)}
                                </div>
                            </div>
                        </div>
                    ))
                )}
            </div>

            {/* Totals + actions */}
            <div className="border-t border-slate-200 dark:border-slate-800 p-4 space-y-1.5 shrink-0">
                <div className="flex justify-between text-sm text-slate-600 dark:text-slate-400">
                    <span>Subtotal</span>
                    <span className="font-mono">Br {fmt(totals.subTotal)}</span>
                </div>
                <div className="flex items-center justify-between text-sm text-slate-600 dark:text-slate-400">
                    <span>Discount</span>
                    <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={discount}
                        onChange={(e) => setDiscount(e.target.value)}
                        className="w-24 text-right px-2 py-0.5 rounded bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white font-mono text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                </div>
                <div className="flex justify-between text-sm text-slate-600 dark:text-slate-400">
                    <span>Tax{settings?.taxEnabled ? ` (${settings.taxRate}%)` : ""}</span>
                    <span className="font-mono">Br {fmt(totals.tax)}</span>
                </div>
                <div className="border-t border-slate-200 dark:border-slate-800 mt-2 pt-2">
                    <div className="flex justify-between">
                        <span className="text-base font-bold text-slate-900 dark:text-white">
                            Total
                        </span>
                        <span className="text-base font-bold text-emerald-600 dark:text-emerald-400 font-mono">
                            Br {fmt(totals.total)}
                        </span>
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-2 mt-4">
                    <button
                        type="button"
                        onClick={onCheckout}
                        disabled={cart.length === 0}
                        className="flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-semibold bg-emerald-600 hover:bg-emerald-700 text-white transition disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                        <Receipt size={14} /> Checkout
                    </button>
                    <button
                        type="button"
                        disabled
                        title="Checkout — coming next"
                        className="flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-semibold bg-emerald-600/50 text-white/80 cursor-not-allowed"
                    >
                        <Receipt size={14} /> Checkout
                    </button>
                </div>
            </div>
        </>
    );
}

function CategoryChip({ label, active, onClick }) {
    return (
        <button
            type="button"
            onClick={onClick}
            className={[
                "whitespace-nowrap px-3 py-1.5 rounded-full text-xs font-medium border transition shrink-0",
                active
                    ? "bg-emerald-600 border-emerald-600 text-white"
                    : "bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:border-slate-400 dark:hover:border-slate-700",
            ].join(" ")}
        >
            {label}
        </button>
    );
}