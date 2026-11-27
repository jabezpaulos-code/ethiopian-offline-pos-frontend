import { useEffect, useMemo, useState } from "react";
import {
    Search, ScanLine, ShoppingCart, User as UserIcon,
    Trash2, Plus, Minus, Receipt, Loader2, Package, X,
} from "lucide-react";
import { store } from "../services/localStore"; // OFFLINE STORE
import BarcodeScanner from "../components/BarcodeScanner";
import CheckoutModal from "../components/CheckoutModal";

function fmt(n) { return Number(n || 0).toFixed(2); }
function fmtQty(n) { const v = Number(n) || 0; return Number.isInteger(v) ? String(v) : v.toFixed(3).replace(/\.?0+$/, ""); }

export default function SalesPage() {
    const [categories, setCategories] = useState([]);
    const [products, setProducts] = useState([]);
    const [settings, setSettings] = useState(null);

    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState("");
    const [activeCategory, setActiveCategory] = useState("");

    const [cart, setCart] = useState([]);
    const [discount, setDiscount] = useState(0);

    const [scannerOpen, setScannerOpen] = useState(false);
    const [toast, setToast] = useState("");
    const [checkoutOpen, setCheckoutOpen] = useState(false);
    const [cartOpen, setCartOpen] = useState(false);

    useEffect(() => {
        async function load() {
            try {
                const prods = await store.getProducts();
                const cats = await store.getCategories();
                
                setCategories(cats);
                setProducts(prods.map(p => ({
                    ...p,
                    sellingPrice: p.selling_price,
                    unitSymbol: "pcs",
                    isActive: true
                })));
                
                setSettings({
                    taxEnabled: false,
                    taxRate: 0,
                    taxInclusive: false,
                    currencySymbol: "Br",
                });
            } catch (err) {
                console.error(err);
            } finally {
                setLoading(false);
            }
        }
        load();
    }, []);

    function flash(msg) { setToast(msg); setTimeout(() => setToast(""), 2500); }

    function addToCart(product) {
        setCart((c) => {
            const existing = c.find((l) => l.productId === product.id);
            if (existing) {
                return c.map((l) => l.productId === product.id ? { ...l, qty: l.qty + 1 } : l);
            }
            return [...c, {
                productId: product.id, name: product.name, sku: product.sku,
                unitSymbol: "pcs", unitPrice: Number(product.sellingPrice) || 0,
                qty: 1, stock: 999,
            }];
        });
    }

    function setQty(productId, qty) {
        setCart((c) => c.map((l) => {
            if (l.productId !== productId) return l;
            return { ...l, qty: Math.max(1, qty) };
        }));
    }

    function removeLine(productId) { setCart((c) => c.filter((l) => l.productId !== productId)); }
    function clearCart() { setCart([]); setDiscount(0); }

    const filtered = useMemo(() => {
        const q = search.toLowerCase().trim();
        return products.filter((p) => {
            if (activeCategory && String(p.category_id) !== activeCategory) return false;
            if (!q) return true;
            const hay = `${p.name} ${p.sku || ""} ${p.barcode || ""}`.toLowerCase();
            return hay.includes(q);
        });
    }, [products, activeCategory, search]);

    const totals = useMemo(() => {
        const subTotal = cart.reduce((s, l) => s + l.qty * l.unitPrice, 0);
        const disc = Math.min(Number(discount) || 0, subTotal);
        return { subTotal, discount: disc, tax: 0, total: subTotal - disc };
    }, [cart, discount]);

    const cartCount = cart.reduce((s, l) => s + l.qty, 0);

    function handleScanned(code) {
        const match = products.find((p) => p.barcode === code);
        if (!match) return flash(`No product matches barcode ${code}`);
        addToCart(match);
        flash(`Added: ${match.name}`);
    }

    function handleCheckoutSuccess(sale) {
        flash(`Sale ${sale.saleNumber} completed.`);
        clearCart();
        // Reload products to reflect any stock changes if we implement them later
        store.getProducts().then(prods => {
             setProducts(prods.map(p => ({
                ...p, sellingPrice: p.selling_price, unitSymbol: "pcs", isActive: true
            })));
        });
    }

    return (
        <div className="h-[calc(100vh-7rem)] flex gap-4 relative">
            <div className="flex-1 flex flex-col min-w-0 gap-3">
                <div className="flex gap-2">
                    <div className="relative flex-1">
                        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                            type="text" value={search} onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search products..." autoFocus
                            className="w-full pl-9 pr-3 py-2.5 rounded-lg bg-white dark:bg-slate-900 text-slate-900 dark:text-white placeholder-slate-400 border border-slate-300 dark:border-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm"
                        />
                    </div>
                    <button
                        type="button" onClick={() => setScannerOpen(true)}
                        className="flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-800 text-slate-700 dark:text-slate-300 text-sm bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                    >
                        <ScanLine size={16} /> <span className="hidden sm:inline">Scan</span>
                    </button>
                </div>

                <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1">
                    <CategoryChip label="All" active={activeCategory === ""} onClick={() => setActiveCategory("")} />
                    {categories.map((c) => (
                        <CategoryChip key={c.id} label={c.name} active={String(activeCategory) === String(c.id)} onClick={() => setActiveCategory(String(c.id))} />
                    ))}
                </div>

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
                                    {search || activeCategory ? "No products match." : "No products available."}
                                </p>
                            </div>
                        </div>
                    ) : (
                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-2">
                            {filtered.map((p) => (
                                <button
                                    key={p.id} type="button" onClick={() => addToCart(p)}
                                    className="text-left p-3 rounded-xl border transition border-slate-200 dark:border-slate-800 hover:border-emerald-500 hover:bg-emerald-50 dark:hover:bg-emerald-500/5 cursor-pointer"
                                >
                                    <div className="font-medium text-xs sm:text-sm text-slate-900 dark:text-white line-clamp-2 leading-tight">
                                        {p.name}
                                    </div>
                                    {p.sku && <div className="text-[10px] font-mono text-slate-400 mt-0.5 truncate">{p.sku}</div>}
                                    <div className="mt-2 text-base font-bold text-emerald-600 dark:text-emerald-400">
                                        Br {fmt(p.sellingPrice)}
                                    </div>
                                </button>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            <div className="hidden lg:flex w-[380px] shrink-0 flex-col bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                <CartPanel cart={cart} totals={totals} discount={discount} setDiscount={setDiscount} setQty={setQty} removeLine={removeLine} clearCart={clearCart} settings={settings} onCheckout={() => setCheckoutOpen(true)} />
            </div>

            {cart.length > 0 && !cartOpen && (
                <button type="button" onClick={() => setCartOpen(true)}
                    className="lg:hidden fixed bottom-4 left-4 right-4 z-40 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl shadow-2xl px-4 py-3 flex items-center justify-between transition"
                >
                    <div className="flex items-center gap-3">
                        <div className="relative">
                            <ShoppingCart size={20} />
                            <span className="absolute -top-2 -right-2 bg-white text-emerald-700 text-[10px] font-bold rounded-full w-5 h-5 flex items-center justify-center">{cartCount}</span>
                        </div>
                        <span className="font-semibold text-sm">View cart</span>
                    </div>
                    <span className="font-bold font-mono">Br {fmt(totals.total)}</span>
                </button>
            )}

            {cartOpen && (
                <div className="lg:hidden fixed inset-0 z-50 flex flex-col">
                    <div className="absolute inset-0 bg-black/50" onClick={() => setCartOpen(false)} />
                    <div className="relative mt-auto bg-white dark:bg-slate-900 rounded-t-2xl shadow-2xl max-h-[92vh] flex flex-col">
                        <div className="pt-2 pb-1 flex flex-col items-center shrink-0"><div className="w-10 h-1 rounded-full bg-slate-300 dark:bg-slate-700" /></div>
                        <div className="px-4 pb-2 flex items-center justify-between border-b border-slate-200 dark:border-slate-800 shrink-0">
                            <div className="flex items-center gap-2">
                                <ShoppingCart size={18} className="text-emerald-600 dark:text-emerald-400" />
                                <h3 className="font-semibold text-slate-900 dark:text-white">Cart ({cartCount})</h3>
                            </div>
                            <button onClick={() => setCartOpen(false)} className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition"><X size={18} /></button>
                        </div>
                        <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
                            <CartPanel cart={cart} totals={totals} discount={discount} setDiscount={setDiscount} setQty={setQty} removeLine={removeLine} clearCart={clearCart} settings={settings} onCheckout={() => setCheckoutOpen(true)} isMobile />
                        </div>
                    </div>
                </div>
            )}

            {toast && <div className="fixed bottom-24 lg:bottom-6 left-1/2 -translate-x-1/2 bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-sm font-medium px-4 py-2.5 rounded-lg shadow-2xl z-[60] max-w-[90vw] text-center">{toast}</div>}

            <BarcodeScanner open={scannerOpen} onDetected={handleScanned} onClose={() => setScannerOpen(false)} />

            <CheckoutModal open={checkoutOpen} cart={cart} totals={totals} discount={Number(discount) || 0} settings={settings} onClose={() => setCheckoutOpen(false)} onSuccess={handleCheckoutSuccess} />
        </div>
    );
}

function CartPanel({ cart, totals, discount, setDiscount, setQty, removeLine, clearCart, settings, onCheckout, isMobile = false }) {
    return (
        <>
            <div className="p-3 border-b border-slate-200 dark:border-slate-800 shrink-0">
                <button type="button" className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-sm border border-slate-200 dark:border-slate-700">
                    <div className="flex items-center gap-2 min-w-0"><UserIcon size={14} className="shrink-0" /><span className="truncate">Walk-in customer</span></div>
                </button>
            </div>
            <div className="flex-1 min-h-0 overflow-y-auto p-3 space-y-2">
                {cart.length === 0 ? (
                    <div className="h-full flex items-center justify-center text-center">
                        <div>
                            <div className="w-12 h-12 mx-auto rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400 mb-3"><ShoppingCart size={22} /></div>
                            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">Cart is empty</p>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Scan or click a product to add it.</p>
                        </div>
                    </div>
                ) : (
                    cart.map((l) => (
                        <div key={l.productId} className="border border-slate-200 dark:border-slate-800 rounded-lg p-2.5">
                            <div className="flex items-start justify-between gap-2 mb-2">
                                <div className="min-w-0 flex-1">
                                    <div className="text-sm font-medium text-slate-900 dark:text-white truncate">{l.name}</div>
                                    <div className="text-[11px] text-slate-500 dark:text-slate-400">Br {fmt(l.unitPrice)} × {fmtQty(l.qty)}</div>
                                </div>
                                <button onClick={() => removeLine(l.productId)} className="w-6 h-6 rounded flex items-center justify-center text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 transition shrink-0"><X size={13} /></button>
                            </div>
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-1">
                                    <button onClick={() => setQty(l.productId, l.qty - 1)} disabled={l.qty <= 1} className="w-7 h-7 rounded-lg border border-slate-300 dark:border-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-400 hover:bg-slate-100 disabled:opacity-40 transition"><Minus size={12} /></button>
                                    <input type="number" value={l.qty} onChange={(e) => setQty(l.productId, parseInt(e.target.value, 10) || 1)} className="w-14 text-center text-sm font-mono px-1 py-1 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white" />
                                    <button onClick={() => setQty(l.productId, l.qty + 1)} className="w-7 h-7 rounded-lg border border-slate-300 dark:border-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-400 hover:bg-slate-100 transition"><Plus size={12} /></button>
                                </div>
                                <div className="text-sm font-bold text-slate-900 dark:text-white font-mono">Br {fmt(l.qty * l.unitPrice)}</div>
                            </div>
                        </div>
                    ))
                )}
            </div>
            <div className={`border-t border-slate-200 dark:border-slate-800 p-4 space-y-1.5 shrink-0 ${isMobile ? "pb-[max(1rem,env(safe-area-inset-bottom))]" : ""}`}>
                <div className="flex justify-between text-sm text-slate-600 dark:text-slate-400"><span>Subtotal</span><span className="font-mono">Br {fmt(totals.subTotal)}</span></div>
                <div className="flex items-center justify-between text-sm text-slate-600 dark:text-slate-400">
                    <span>Discount</span>
                    <input type="number" min="0" step="0.01" value={discount} onChange={(e) => setDiscount(e.target.value)} className="w-24 text-right px-2 py-0.5 rounded bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white font-mono text-sm" />
                </div>
                <div className="border-t border-slate-200 dark:border-slate-800 mt-2 pt-2">
                    <div className="flex justify-between"><span className="text-base font-bold text-slate-900 dark:text-white">Total</span><span className="text-base font-bold text-emerald-600 dark:text-emerald-400 font-mono">Br {fmt(totals.total)}</span></div>
                </div>
                <div className="grid grid-cols-2 gap-2 mt-4">
                    <button type="button" onClick={clearCart} disabled={cart.length === 0} className="flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 disabled:opacity-40 transition"><Trash2 size={14} /> Clear</button>
                    <button type="button" onClick={onCheckout} disabled={cart.length === 0} className="flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-semibold bg-emerald-600 hover:bg-emerald-700 text-white transition disabled:opacity-40"><Receipt size={14} /> Checkout</button>
                </div>
            </div>
        </>
    );
}

function CategoryChip({ label, active, onClick }) {
    return (
        <button type="button" onClick={onClick} className={`whitespace-nowrap px-3 py-1.5 rounded-full text-xs font-medium border transition shrink-0 ${active ? "bg-emerald-600 border-emerald-600 text-white" : "bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-800 text-slate-600 hover:border-slate-400"}`}>{label}</button>
    );
}