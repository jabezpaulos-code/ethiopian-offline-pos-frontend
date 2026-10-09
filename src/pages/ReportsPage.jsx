import { useEffect, useMemo, useState } from "react";
import {
    TrendingUp, DollarSign, ShoppingCart, Receipt, Loader2, AlertCircle,
    Calendar, Package, TrendingDown, BarChart3,
} from "lucide-react";
import {
    ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip,
    CartesianGrid, LineChart, Line, PieChart, Pie, Cell, Legend,
} from "recharts";
import { reportsService } from "../services/reportsService";

const CHART_COLORS = ["#10b981", "#3b82f6", "#f59e0b", "#ef4444", "#8b5cf6", "#06b6d4", "#ec4899"];

function fmt(n) {
    return Number(n || 0).toFixed(2);
}
function fmtShort(n) {
    const v = Number(n || 0);
    if (Math.abs(v) >= 1_000_000) return (v / 1_000_000).toFixed(1) + "M";
    if (Math.abs(v) >= 1_000) return (v / 1_000).toFixed(1) + "K";
    return v.toFixed(0);
}
function dateOnly(d) {
    const x = new Date(d);
    return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`;
}
function todayStr() { return dateOnly(new Date()); }
function startOfDaysAgo(n) {
    const d = new Date();
    d.setDate(d.getDate() - n);
    return dateOnly(d);
}

export default function ReportsPage() {
    const [fromDate, setFromDate] = useState(startOfDaysAgo(6));
    const [toDate, setToDate] = useState(todayStr());

    const [summary, setSummary] = useState(null);
    const [top, setTop] = useState([]);
    const [payments, setPayments] = useState([]);
    const [profit, setProfit] = useState(null);
    const [lowStock, setLowStock] = useState([]);
    const [expiring, setExpiring] = useState([]);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    async function load() {
        setLoading(true);
        setError("");
        try {
            const [s, t, p, pr, ls, ex] = await Promise.all([
                reportsService.salesSummary(fromDate, toDate),
                reportsService.topProducts(fromDate, toDate, 10),
                reportsService.paymentMethods(fromDate, toDate),
                reportsService.profit(fromDate, toDate),
                reportsService.lowStock(),
                reportsService.expiring(7),
            ]);
            setSummary(s);
            setTop(t);
            setPayments(p);
            setProfit(pr);
            setLowStock(ls);
            setExpiring(ex);
        } catch (err) {
            setError(err?.response?.data?.message || "Could not load reports.");
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => { load(); }, [fromDate, toDate]);

    function applyQuickRange(range) {
        if (range === "today") { setFromDate(todayStr()); setToDate(todayStr()); }
        else if (range === "week") { setFromDate(startOfDaysAgo(6)); setToDate(todayStr()); }
        else if (range === "month") { setFromDate(startOfDaysAgo(29)); setToDate(todayStr()); }
    }

    const chartData = useMemo(() => {
        if (!summary?.daily) return [];
        return summary.daily.map((d) => ({
            date: new Date(d.date).toLocaleDateString(undefined, { month: "short", day: "numeric" }),
            revenue: Number(d.revenue),
            count: d.count,
        }));
    }, [summary]);

    const paymentsChart = useMemo(() => {
        return payments.filter((p) => Number(p.amount) > 0).map((p) => ({
            name: p.method,
            value: Math.abs(Number(p.amount)),
        }));
    }, [payments]);

    return (
        <div className="space-y-6">
            {/* Header + range picker */}
            <div className="flex items-start justify-between gap-4 flex-wrap">
                <div>
                    <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
                        Reports
                    </h2>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                        Sales, profit, and inventory analytics.
                    </p>
                </div>
                <div className="flex flex-wrap gap-2 items-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-2">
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
                    <div className="flex gap-1 ml-1">
                        <QuickBtn label="Today" onClick={() => applyQuickRange("today")} />
                        <QuickBtn label="7d" onClick={() => applyQuickRange("week")} />
                        <QuickBtn label="30d" onClick={() => applyQuickRange("month")} />
                    </div>
                </div>
            </div>

            {error && (
                <div className="flex items-start gap-2 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/40 text-red-700 dark:text-red-300 text-sm rounded-lg px-4 py-3">
                    <AlertCircle size={16} className="shrink-0 mt-0.5" />
                    <span>{error}</span>
                </div>
            )}

            {loading ? (
                <div className="flex items-center justify-center py-16 text-slate-500 dark:text-slate-400">
                    <Loader2 className="animate-spin mr-2" size={20} /> Loading reports...
                </div>
            ) : (
                <>
                    {/* Summary cards */}
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                        <Stat icon={DollarSign} label="Revenue" value={`Br ${fmt(summary?.totalRevenue)}`} color="text-emerald-600 dark:text-emerald-400" />
                        <Stat icon={ShoppingCart} label="Sales" value={summary?.salesCount || 0} color="text-blue-600 dark:text-blue-400" />
                        <Stat icon={Receipt} label="Avg Ticket" value={`Br ${fmt(summary?.averageTicket)}`} color="text-purple-600 dark:text-purple-400" />
                        <Stat icon={TrendingUp} label="Profit" value={`Br ${fmt(profit?.profit)}`} sub={`${fmt(profit?.margin)}% margin`} color="text-amber-600 dark:text-amber-400" />
                    </div>

                    {/* Revenue chart */}
                    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
                        <div className="flex items-center gap-2 mb-4">
                            <BarChart3 size={16} className="text-emerald-600 dark:text-emerald-400" />
                            <h3 className="font-semibold text-slate-900 dark:text-white">Revenue over time</h3>
                        </div>
                        {chartData.length === 0 ? (
                            <div className="text-center text-slate-500 dark:text-slate-400 py-12 text-sm">
                                No data for this range.
                            </div>
                        ) : (
                            <div className="h-64">
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart data={chartData}>
                                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                                        <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                                        <YAxis tick={{ fontSize: 11 }} tickFormatter={fmtShort} />
                                        <Tooltip
                                            formatter={(v) => [`Br ${fmt(v)}`, "Revenue"]}
                                            contentStyle={{ fontSize: "12px", borderRadius: "8px" }}
                                        />
                                        <Bar dataKey="revenue" fill="#10b981" radius={[6, 6, 0, 0]} />
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>
                        )}
                    </div>

                    {/* Two-column: Top products + Payment breakdown */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
                            <h3 className="font-semibold text-slate-900 dark:text-white mb-4">
                                Top Products
                            </h3>
                            {top.length === 0 ? (
                                <p className="text-sm text-slate-500 dark:text-slate-400 py-8 text-center">No sales yet.</p>
                            ) : (
                                <div className="space-y-2">
                                    {top.map((p, i) => (
                                        <div key={p.productId} className="flex items-center gap-3">
                                            <div className="w-6 h-6 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-[10px] font-bold text-slate-600 dark:text-slate-400 shrink-0">
                                                {i + 1}
                                            </div>
                                            <div className="min-w-0 flex-1">
                                                <div className="text-sm font-medium text-slate-900 dark:text-white truncate">
                                                    {p.productName}
                                                </div>
                                                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                                                    {Number(p.quantitySold)} sold · profit Br {fmt(p.profit)}
                                                </div>
                                            </div>
                                            <div className="text-sm font-mono text-slate-900 dark:text-white">
                                                Br {fmt(p.revenue)}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
                            <h3 className="font-semibold text-slate-900 dark:text-white mb-4">
                                Payment Methods
                            </h3>
                            {paymentsChart.length === 0 ? (
                                <p className="text-sm text-slate-500 dark:text-slate-400 py-8 text-center">No payments yet.</p>
                            ) : (
                                <div className="h-64">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <PieChart>
                                            <Pie
                                                data={paymentsChart}
                                                dataKey="value"
                                                nameKey="name"
                                                cx="50%"
                                                cy="50%"
                                                outerRadius={80}
                                                label={(e) => e.name}
                                            >
                                                {paymentsChart.map((_, i) => (
                                                    <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                                                ))}
                                            </Pie>
                                            <Tooltip formatter={(v) => `Br ${fmt(v)}`} />
                                        </PieChart>
                                    </ResponsiveContainer>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Alerts: Low stock + Expiring */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
                            <div className="flex items-center gap-2 mb-4">
                                <TrendingDown size={16} className="text-amber-600 dark:text-amber-400" />
                                <h3 className="font-semibold text-slate-900 dark:text-white">
                                    Low Stock ({lowStock.length})
                                </h3>
                            </div>
                            {lowStock.length === 0 ? (
                                <p className="text-sm text-slate-500 dark:text-slate-400 py-4 text-center">
                                    All products are well stocked.
                                </p>
                            ) : (
                                <div className="space-y-1.5 max-h-64 overflow-y-auto">
                                    {lowStock.map((i) => (
                                        <div key={i.productId} className="flex justify-between text-sm py-1.5 border-b border-slate-100 dark:border-slate-800 last:border-0">
                                            <span className="text-slate-700 dark:text-slate-300 truncate">
                                                {i.productName}
                                            </span>
                                            <span className={`font-mono font-medium ${i.status === "Out" ? "text-red-600 dark:text-red-400" : "text-amber-600 dark:text-amber-400"}`}>
                                                {Number(i.quantityOnHand)} / {Number(i.reorderLevel)}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
                            <div className="flex items-center gap-2 mb-4">
                                <Package size={16} className="text-orange-600 dark:text-orange-400" />
                                <h3 className="font-semibold text-slate-900 dark:text-white">
                                    Expiring Soon ({expiring.length})
                                </h3>
                            </div>
                            {expiring.length === 0 ? (
                                <p className="text-sm text-slate-500 dark:text-slate-400 py-4 text-center">
                                    No batches expiring within 7 days.
                                </p>
                            ) : (
                                <div className="space-y-1.5 max-h-64 overflow-y-auto">
                                    {expiring.map((b) => (
                                        <div key={b.id} className="flex justify-between text-sm py-1.5 border-b border-slate-100 dark:border-slate-800 last:border-0">
                                            <div className="min-w-0 flex-1">
                                                <div className="text-slate-700 dark:text-slate-300 truncate">
                                                    {b.productName}
                                                </div>
                                                <div className="text-[10px] text-slate-500 dark:text-slate-400">
                                                    {b.daysUntilExpiry < 0
                                                        ? `Expired ${Math.abs(b.daysUntilExpiry)}d ago`
                                                        : `${b.daysUntilExpiry}d left`}
                                                </div>
                                            </div>
                                            <span className={`font-mono font-medium ${b.status === "Expired" ? "text-red-600 dark:text-red-400" : "text-orange-600 dark:text-orange-400"}`}>
                                                {Number(b.quantityRemaining)}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </>
            )}
        </div>
    );
}

function Stat({ icon: Icon, label, value, sub, color }) {
    return (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
            <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">{label}</span>
                <Icon size={16} className={color} />
            </div>
            <div className={`text-2xl font-bold ${color}`}>{value}</div>
            {sub && <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">{sub}</div>}
        </div>
    );
}

function QuickBtn({ label, onClick }) {
    return (
        <button
            type="button"
            onClick={onClick}
            className="px-2.5 py-1 rounded-lg text-xs font-medium border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
        >
            {label}
        </button>
    );
}

const dateCls =
    "px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-300 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm";