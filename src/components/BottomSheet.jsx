import { useEffect, useRef, useState } from "react";
import { X, Minus, Plus, Trash2, Percent, Tag } from "lucide-react";

function fmt(n) {
    return Number(n || 0).toFixed(2);
}

function fmtQty(n) {
    const v = Number(n) || 0;
    return Number.isInteger(v) ? String(v) : v.toFixed(3).replace(/\.?0+$/, "");
}

const DISCOUNT_PRESETS = [5, 10, 15, 20, 25];

export default function BottomSheet({
    open,
    item,
    currencySymbol = "Br",
    onUpdateQty,
    onUpdateDiscount,
    onRemove,
    onClose,
}) {
    const [localQty, setLocalQty] = useState(1);
    const [discountPct, setDiscountPct] = useState(0);
    const [discountAmt, setDiscountAmt] = useState(0);
    const [discountMode, setDiscountMode] = useState("pct"); // "pct" or "amt"
    const sheetRef = useRef(null);

    useEffect(() => {
        if (open && item) {
            setLocalQty(item.qty || 1);
            setDiscountPct(item.discountPct || 0);
            setDiscountAmt(item.discountAmt || 0);
            setDiscountMode("pct");
        }
    }, [open, item]);

    if (!open || !item) return null;

    const lineSubtotal = localQty * item.unitPrice;
    const discountValue =
        discountMode === "pct"
            ? lineSubtotal * (discountPct / 100)
            : Math.min(discountAmt, lineSubtotal);
    const lineTotal = Math.max(0, lineSubtotal - discountValue);

    function handleSave() {
        onUpdateQty(item.productId, localQty);
        if (onUpdateDiscount) {
            onUpdateDiscount(item.productId, {
                discountPct: discountMode === "pct" ? discountPct : 0,
                discountAmt: discountMode === "amt" ? discountAmt : 0,
            });
        }
        onClose();
    }

    function handleRemove() {
        onRemove(item.productId);
        onClose();
    }

    function incrementQty() {
        if (localQty < item.stock) setLocalQty(localQty + 1);
    }

    function decrementQty() {
        if (localQty > 1) setLocalQty(localQty - 1);
    }

    return (
        <div className="fixed inset-0 z-[60] flex flex-col">
            {/* Backdrop */}
            <div
                className="absolute inset-0 bg-black/50 animate-fade-in"
                onClick={onClose}
            />

            {/* Sheet */}
            <div
                ref={sheetRef}
                className="relative mt-auto bg-white dark:bg-[#111827] rounded-t-[var(--radius-xl)] shadow-xl animate-slide-up max-h-[88vh] flex flex-col lg:rounded-[var(--radius-xl)] lg:max-w-md lg:mx-auto lg:my-auto lg:mt-auto lg:mb-auto"
            >
                {/* Drag handle */}
                <div className="pt-3 pb-1 flex justify-center shrink-0 lg:hidden">
                    <div className="w-10 h-1 rounded-full bg-border dark:bg-white/15" />
                </div>

                {/* Header */}
                <div className="px-5 pb-3 pt-1 flex items-start justify-between border-b border-border dark:border-white/8 shrink-0">
                    <div className="min-w-0 flex-1">
                        <h3 className="font-semibold text-primary-text dark:text-white text-base">
                            {item.name}
                        </h3>
                        <div className="flex items-center gap-2 mt-1 text-xs text-secondary-text dark:text-soft-blue/60">
                            <span>{currencySymbol} {fmt(item.unitPrice)} / {item.unitSymbol || "unit"}</span>
                            <span className="text-border dark:text-white/15">•</span>
                            <span>{fmtQty(item.stock)} in stock</span>
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        className="w-8 h-8 rounded-[var(--radius-sm)] flex items-center justify-center text-secondary-text hover:bg-surface dark:hover:bg-white/5 transition shrink-0 ml-2"
                        aria-label="Close"
                    >
                        <X size={16} />
                    </button>
                </div>

                {/* Content */}
                <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
                    {/* Quantity */}
                    <div>
                        <label className="block text-xs font-medium text-secondary-text dark:text-soft-blue/60 mb-2 uppercase tracking-wide">
                            Quantity
                        </label>
                        <div className="flex items-center gap-3">
                            <button
                                type="button"
                                onClick={decrementQty}
                                disabled={localQty <= 1}
                                className="w-11 h-11 rounded-[var(--radius-md)] border border-border dark:border-white/10 flex items-center justify-center text-secondary-text hover:bg-surface dark:hover:bg-white/5 disabled:opacity-30 transition"
                            >
                                <Minus size={16} />
                            </button>
                            <input
                                type="number"
                                min="1"
                                max={item.stock}
                                value={localQty}
                                onChange={(e) => {
                                    const v = parseInt(e.target.value, 10) || 1;
                                    setLocalQty(Math.max(1, Math.min(v, item.stock)));
                                }}
                                className="flex-1 text-center text-xl font-semibold font-mono px-2 py-2.5 rounded-[var(--radius-md)] bg-surface dark:bg-white/5 border border-border dark:border-white/10 text-primary-text dark:text-white focus:outline-none focus:ring-2 focus:ring-cyan"
                            />
                            <button
                                type="button"
                                onClick={incrementQty}
                                disabled={localQty >= item.stock}
                                className="w-11 h-11 rounded-[var(--radius-md)] border border-border dark:border-white/10 flex items-center justify-center text-secondary-text hover:bg-surface dark:hover:bg-white/5 disabled:opacity-30 transition"
                            >
                                <Plus size={16} />
                            </button>
                        </div>
                    </div>

                    {/* Discount */}
                    <div>
                        <div className="flex items-center justify-between mb-2">
                            <label className="text-xs font-medium text-secondary-text dark:text-soft-blue/60 uppercase tracking-wide">
                                Discount
                            </label>
                            <div className="flex rounded-[var(--radius-sm)] bg-surface dark:bg-white/5 p-0.5">
                                <button
                                    type="button"
                                    onClick={() => setDiscountMode("pct")}
                                    className={[
                                        "flex items-center gap-1 px-2.5 py-1 rounded-[4px] text-xs font-medium transition",
                                        discountMode === "pct"
                                            ? "bg-white dark:bg-white/10 text-cyan shadow-sm"
                                            : "text-secondary-text dark:text-soft-blue/50",
                                    ].join(" ")}
                                >
                                    <Percent size={11} /> %
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setDiscountMode("amt")}
                                    className={[
                                        "flex items-center gap-1 px-2.5 py-1 rounded-[4px] text-xs font-medium transition",
                                        discountMode === "amt"
                                            ? "bg-white dark:bg-white/10 text-cyan shadow-sm"
                                            : "text-secondary-text dark:text-soft-blue/50",
                                    ].join(" ")}
                                >
                                    <Tag size={11} /> {currencySymbol}
                                </button>
                            </div>
                        </div>

                        {discountMode === "pct" ? (
                            <>
                                <input
                                    type="number"
                                    min="0"
                                    max="100"
                                    step="0.5"
                                    value={discountPct}
                                    onChange={(e) =>
                                        setDiscountPct(Math.max(0, Math.min(100, Number(e.target.value) || 0)))
                                    }
                                    className="w-full text-center text-lg font-mono px-3 py-2.5 rounded-[var(--radius-md)] bg-surface dark:bg-white/5 border border-border dark:border-white/10 text-primary-text dark:text-white focus:outline-none focus:ring-2 focus:ring-cyan"
                                    placeholder="0"
                                />
                                <div className="flex gap-1.5 mt-2">
                                    {DISCOUNT_PRESETS.map((v) => (
                                        <button
                                            key={v}
                                            type="button"
                                            onClick={() => setDiscountPct(v)}
                                            className={[
                                                "flex-1 py-1.5 rounded-[var(--radius-sm)] text-xs font-medium transition",
                                                discountPct === v
                                                    ? "bg-cyan/10 text-cyan border border-cyan/30"
                                                    : "bg-surface dark:bg-white/5 text-secondary-text dark:text-soft-blue/50 border border-transparent hover:border-border dark:hover:border-white/10",
                                            ].join(" ")}
                                        >
                                            {v}%
                                        </button>
                                    ))}
                                </div>
                            </>
                        ) : (
                            <input
                                type="number"
                                min="0"
                                max={lineSubtotal}
                                step="0.01"
                                value={discountAmt}
                                onChange={(e) =>
                                    setDiscountAmt(Math.max(0, Math.min(lineSubtotal, Number(e.target.value) || 0)))
                                }
                                className="w-full text-center text-lg font-mono px-3 py-2.5 rounded-[var(--radius-md)] bg-surface dark:bg-white/5 border border-border dark:border-white/10 text-primary-text dark:text-white focus:outline-none focus:ring-2 focus:ring-cyan"
                                placeholder="0.00"
                            />
                        )}
                    </div>

                    {/* Line totals summary */}
                    <div className="bg-surface dark:bg-white/3 rounded-[var(--radius-md)] p-3.5 space-y-1.5">
                        <div className="flex justify-between text-sm text-secondary-text dark:text-soft-blue/60">
                            <span>Subtotal</span>
                            <span className="font-mono">{currencySymbol} {fmt(lineSubtotal)}</span>
                        </div>
                        {discountValue > 0 && (
                            <div className="flex justify-between text-sm text-error">
                                <span>Discount</span>
                                <span className="font-mono">-{currencySymbol} {fmt(discountValue)}</span>
                            </div>
                        )}
                        <div className="border-t border-border dark:border-white/8 pt-1.5 mt-1.5">
                            <div className="flex justify-between">
                                <span className="text-sm font-semibold text-primary-text dark:text-white">Line Total</span>
                                <span className="text-lg font-bold text-cyan font-mono">
                                    {currencySymbol} {fmt(lineTotal)}
                                </span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Actions */}
                <div className="px-5 py-4 border-t border-border dark:border-white/8 shrink-0 pb-safe">
                    <div className="flex gap-2.5">
                        <button
                            type="button"
                            onClick={handleRemove}
                            className="w-11 h-11 rounded-[var(--radius-md)] border border-error/20 flex items-center justify-center text-error hover:bg-error/5 transition shrink-0"
                            title="Remove from cart"
                        >
                            <Trash2 size={16} />
                        </button>
                        <button
                            type="button"
                            onClick={handleSave}
                            className="flex-1 h-11 rounded-[var(--radius-md)] bg-cyan hover:bg-cyan-hover text-white text-sm font-semibold transition"
                        >
                            Update Item
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
