import { useEffect, useMemo, useState } from "react";
import {
    TrendingUp, Package, AlertTriangle, Users, CalendarClock,
    Loader2, DollarSign, ShoppingCart, Receipt,
} from "lucide-react";
import {
    ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid,
} from "recharts";
import { useAuth } from "../contexts/AuthContext";
import { inventoryService } from "../services/inventoryService";
import { productsService } from "../services/productsService";
import { customersService } from "../services/customersService";
import { reportsService } from "../services/reportsService";
import { getDb } from "../services/localDb";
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
function daysAgo(n) { const d = new Date(); d.setDate(d.getDate() - n); return dateOnly(d); }

export default function DashboardPage() {
    const { user, hasPermission } = useAuth();

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [stats, setStats] = useState({
        products: 0,
        customers: 0,
        lowStock: 0,
        outOfStock: 0,
        expiring: 0,
    });

    const [today, setToday] = useState(null);
    const [week, setWeek] = useState(null);
    const [month, setMonth] = useState(null);
    const [topProducts, setTopProducts] = useState([]);

    const canViewReports = hasPermission("Reports.View");
    const canViewInventory = hasPermission("Inventory.View");

    useEffect(() => {
        let cancelled = false;

        async function safe(promise, fallback) {
            try { return await promise; }
            catch { return fallback; }
        }

        async function load() {
            // 1. Read from the local phone database
            const db = await getDb();
            const prodRes = await db.query("SELECT count(*) as count FROM products");
            const salesRes = await db.query("SELECT count(*) as count FROM sales");
            
            if (cancelled) return;

            // 2. Set the stats using local data
            setStats({
                products: prodRes.values[0].count,
                customers: 0, // We haven't built the offline customers table yet
                lowStock: 0,
                outOfStock: 0,
                expiring: 0,
            });

            // 3. Since we are offline, clear the network API calls
            // so it doesn't show errors on the Dashboard
            setLoading(false);
            return; 
            
            /* --- The old API calls are ignored for now --- */
            // Sales figures — only if the user has Reports.View
            if (canViewReports) {
                const [todayData, weekData, monthData, topData] = await Promise.all([
                    safe(reportsService.salesSummary(todayStr(), todayStr()), null),
                    safe(reportsService.salesSummary(daysAgo(6), todayStr()), null),
                    safe(reportsService.salesSummary(daysAgo(29), todayStr()), null),
                    safe(reportsService.topProducts(daysAgo(6), todayStr(), 3), []),
                ]);

                if (cancelled) return;
                setToday(todayData);
                setWeek(weekData);
                setMonth(monthData);
                setTopProducts(topData);
            }

            setLoading(false);
        }

        load();
        return () => { cancelled = true; };
    }, [canViewReports]);

    const weekChart = useMemo(() => {
        if (!week?.daily) return [];
        return week.daily.map((d) => ({
            date: new Date(d.date).toLocaleDateString(undefined, { weekday: "short" }),
            revenue: Number(d.revenue),
        }));
    }, [week]);

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-[50vh] text-slate-500 dark:text-slate-400">
                <Loader2 className="animate-spin mr-2" size={20} /> Loading dashboard...
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div>
                <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
                    Welcome back, {user?.fullName || user?.username}
                </h2>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                    Here's a snapshot of your business.
                </p>
            </div>

            {error && (
                <div className="bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/40 text-red-700 dark:text-red-300 text-sm rounded-lg px-4 py-3">
                    {error}
                </div>
            )}

            {/* ===== Sales figures (only if Reports.View) ===== */}
            {canViewReports ? (
                <>
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                        <StatCard
                            icon={DollarSign}
                            label="Today's Revenue"
                            value={`Br ${fmt(today?.totalRevenue)}`}
                            sub={`${today?.salesCount || 0} sales`}
                            color="text-emerald-600 dark:text-emerald-400"
                            bg="bg-emerald-100 dark:bg-emerald-500/10"
                        />
                        <StatCard
                            icon={TrendingUp}
                            label="Last 7 Days"
                            value={`Br ${fmt(week?.totalRevenue)}`}
                            sub={`${week?.salesCount || 0} sales`}
                            color="text-blue-600 dark:text-blue-400"
                            bg="bg-blue-100 dark:bg-blue-500/10"
                        />
                        <StatCard
                            icon={Receipt}
                            label="Last 30 Days"
                            value={`Br ${fmt(month?.totalRevenue)}`}
                            sub={`Avg ticket Br ${fmt(month?.averageTicket)}`}
                            color="text-purple-600 dark:text-purple-400"
                            bg="bg-purple-100 dark:bg-purple-500/10"
                        />
                        <StatCard
                            icon={ShoppingCart}
                            label="Total Customers"
                            value={stats.customers}
                            sub="active customers"
                            color="text-amber-600 dark:text-amber-400"
                            bg="bg-amber-100 dark:bg-amber-500/10"
                        />
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        {/* Revenue chart */}
                        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
                            <h3 className="font-semibold text-slate-900 dark:text-white mb-4">
                                Revenue — Last 7 Days
                            </h3>
                            {weekChart.length === 0 ? (
                                <p className="text-sm text-slate-500 dark:text-slate-400 py-8 text-center">
                                    No sales yet.
                                </p>
                            ) : (
                                <div className="h-56">
                                    <ResponsiveContainer>
                                        <BarChart data={weekChart}>
                                            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                                            <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                                            <YAxis tick={{ fontSize: 11 }} tickFormatter={fmtShort} />
                                            <Tooltip formatter={(v) => [`Br ${fmt(v)}`, "Revenue"]} />
                                            <Bar dataKey="revenue" fill="#10b981" radius={[6, 6, 0, 0]} />
                                        </BarChart>
                                    </ResponsiveContainer>
                                </div>
                            )}
                        </div>

                        {/* Top products */}
                        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
                            <h3 className="font-semibold text-slate-900 dark:text-white mb-4">
                                Top Products This Week
                            </h3>
                            {topProducts.length === 0 ? (
                                <p className="text-sm text-slate-500 dark:text-slate-400 py-8 text-center">
                                    No sales this week.
                                </p>
                            ) : (
                                <div className="space-y-3">
                                    {topProducts.map((p, i) => (
                                        <div key={p.productId} className="flex items-center gap-3">
                                            <div className="w-7 h-7 rounded-full bg-emerald-100 dark:bg-emerald-500/20 flex items-center justify-center text-xs font-bold text-emerald-700 dark:text-emerald-400 shrink-0">
                                                {i + 1}
                                            </div>
                                            <div className="min-w-0 flex-1">
                                                <div className="text-sm font-medium text-slate-900 dark:text-white truncate">
                                                    {p.productName}
                                                </div>
                                                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                                                    {Number(p.quantitySold)} sold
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
                    </div>
                </>
            ) : (
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
                    <div className="flex items-start gap-3">
                        <div className="w-9 h-9 rounded-lg bg-blue-100 dark:bg-blue-500/10 flex items-center justify-center text-blue-600 dark:text-blue-400 shrink-0">
                            <TrendingUp size={18} />
                        </div>
                        <div>
                            <h3 className="font-semibold text-slate-900 dark:text-white">
                                Sales figures
                            </h3>
                            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                                Ask your manager or admin for reports access to see revenue metrics here.
                            </p>
                        </div>
                    </div>
                </div>
            )}

            {/* ===== Inventory alerts ===== */}
            {canViewInventory && (
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    <StatCard
                        icon={Package}
                        label="Products"
                        value={stats.products}
                        color="text-blue-600 dark:text-blue-400"
                        bg="bg-blue-100 dark:bg-blue-500/10"
                    />
                    <StatCard
                        icon={AlertTriangle}
                        label="Low Stock"
                        value={stats.lowStock}
                        color="text-amber-600 dark:text-amber-400"
                        bg="bg-amber-100 dark:bg-amber-500/10"
                    />
                    <StatCard
                        icon={AlertTriangle}
                        label="Out of Stock"
                        value={stats.outOfStock}
                        color="text-red-600 dark:text-red-400"
                        bg="bg-red-100 dark:bg-red-500/10"
                    />
                    <StatCard
                        icon={CalendarClock}
                        label="Expiring Soon"
                        value={stats.expiring}
                        color="text-orange-600 dark:text-orange-400"
                        bg="bg-orange-100 dark:bg-orange-500/10"
                    />
                </div>
            )}

            {!canViewInventory && (
                <div className="grid grid-cols-2 gap-4">
                    <StatCard
                        icon={Package}
                        label="Products"
                        value={stats.products}
                        color="text-blue-600 dark:text-blue-400"
                        bg="bg-blue-100 dark:bg-blue-500/10"
                    />
                    <StatCard
                        icon={Users}
                        label="Customers"
                        value={stats.customers}
                        color="text-purple-600 dark:text-purple-400"
                        bg="bg-purple-100 dark:bg-purple-500/10"
                    />
                </div>
            )}
        </div>
    );
}

function StatCard({ icon: Icon, label, value, sub, color, bg }) {
    return (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
            <div className="flex items-start justify-between">
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    {label}
                </div>
                <div className={`w-8 h-8 rounded-lg ${bg} flex items-center justify-center`}>
                    <Icon size={16} className={color} />
                </div>
            </div>
            <div className={`text-2xl font-bold mt-2 ${color}`}>
                {value}
            </div>
            {sub && (
                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    {sub}
                </div>
            )}
        </div>
    );
}