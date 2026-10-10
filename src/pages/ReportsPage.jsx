import { useEffect, useMemo, useState } from "react";
import {
    DollarSign, ShoppingCart, Receipt, TrendingUp, Loader2, AlertCircle,
    Calendar, Package, TrendingDown, BarChart3, Boxes, Undo2, Users, UserMinus, Truck,
} from "lucide-react";
import {
    ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip,
    CartesianGrid, PieChart, Pie, Cell, LineChart, Line, Legend,
} from "recharts";
import { reportsService } from "../services/reportsService";
import { expensesService, EXPENSE_CATEGORIES } from "../services/expensesService";
const CHART_COLORS = ["#10b981", "#3b82f6", "#f59e0b", "#ef4444", "#8b5cf6", "#06b6d4", "#ec4899"];

function fmt(n) { return Number(n || 0).toFixed(2); }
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

const TABS = [
    { id: "sales", label: "Sales" },
    { id: "inventory", label: "Inventory" },
    { id: "customers", label: "Customers" },
    { id: "suppliers", label: "Suppliers" },
    { id: "expenses", label: "Expenses" },
];
export default function ReportsPage() {
    const [tab, setTab] = useState("sales");

    return (
        <div className="space-y-6">
            <div>
                <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Reports</h2>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                    Business analytics and operational insights.
                </p>
            </div>

            {/* Tabs */}
            <div className="border-b border-slate-200 dark:border-slate-800">
                <div className="flex gap-1 -mb-px">
                    {TABS.map((t) => (
                        <button
                            key={t.id}
                            onClick={() => setTab(t.id)}
                            className={[
                                "px-4 py-2.5 text-sm font-medium border-b-2 transition",
                                tab === t.id
                                    ? "border-emerald-500 text-emerald-600 dark:text-emerald-400"
                                    : "border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300",
                            ].join(" ")}
                        >
                            {t.label}
                        </button>
                    ))}
                </div>
            </div>

            {tab === "sales" && <SalesTab />}
            {tab === "inventory" && <InventoryTab />}
            {tab === "customers" && <CustomersTab />}
            {tab === "suppliers" && <SuppliersTab />}
            {tab === "expenses" && <ExpensesTab />}
        </div>
    );
}

/* =================== SALES TAB =================== */

function SalesTab() {
    const [fromDate, setFromDate] = useState(daysAgo(6));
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
        setLoading(true); setError("");
        try {
            const [s, t, p, pr, ls, ex] = await Promise.all([
                reportsService.salesSummary(fromDate, toDate),
                reportsService.topProducts(fromDate, toDate, 10),
                reportsService.paymentMethods(fromDate, toDate),
                reportsService.profit(fromDate, toDate),
                reportsService.lowStock(),
                reportsService.expiring(7),
            ]);
            setSummary(s); setTop(t); setPayments(p); setProfit(pr);
            setLowStock(ls); setExpiring(ex);
        } catch (err) {
            setError(err?.response?.data?.message || "Could not load reports.");
        } finally { setLoading(false); }
    }

    useEffect(() => { load(); }, [fromDate, toDate]);

    function quick(r) {
        if (r === "today") { setFromDate(todayStr()); setToDate(todayStr()); }
        else if (r === "week") { setFromDate(daysAgo(6)); setToDate(todayStr()); }
        else if (r === "month") { setFromDate(daysAgo(29)); setToDate(todayStr()); }
    }

    const chartData = useMemo(() =>
        (summary?.daily || []).map((d) => ({
            date: new Date(d.date).toLocaleDateString(undefined, { month: "short", day: "numeric" }),
            revenue: Number(d.revenue),
        })), [summary]);

    const paymentsChart = useMemo(() =>
        payments.filter((p) => Number(p.amount) > 0)
            .map((p) => ({ name: p.method, value: Math.abs(Number(p.amount)) })),
        [payments]);

    return (
        <div className="space-y-6">
            <RangePicker
                from={fromDate} to={toDate}
                setFrom={setFromDate} setTo={setToDate}
                onQuick={quick}
            />

            {error && <ErrorBanner msg={error} />}

            {loading ? <Loading /> : (
                <>
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                        <Stat icon={DollarSign} label="Revenue" value={`Br ${fmt(summary?.totalRevenue)}`} color="text-emerald-600 dark:text-emerald-400" />
                        <Stat icon={ShoppingCart} label="Sales" value={summary?.salesCount || 0} color="text-blue-600 dark:text-blue-400" />
                        <Stat icon={Receipt} label="Avg Ticket" value={`Br ${fmt(summary?.averageTicket)}`} color="text-purple-600 dark:text-purple-400" />
                        <Stat icon={TrendingUp} label="Profit" value={`Br ${fmt(profit?.profit)}`} sub={`${fmt(profit?.margin)}% margin`} color="text-amber-600 dark:text-amber-400" />
                    </div>

                    <Card title="Revenue over time" icon={BarChart3}>
                        {chartData.length === 0 ? (
                            <Empty msg="No data for this range." />
                        ) : (
                            <div className="h-64">
                                <ResponsiveContainer>
                                    <BarChart data={chartData}>
                                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                                        <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                                        <YAxis tick={{ fontSize: 11 }} tickFormatter={fmtShort} />
                                        <Tooltip formatter={(v) => [`Br ${fmt(v)}`, "Revenue"]} />
                                        <Bar dataKey="revenue" fill="#10b981" radius={[6, 6, 0, 0]} />
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>
                        )}
                    </Card>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        <Card title="Top Products">
                            {top.length === 0 ? <Empty msg="No sales yet." /> : (
                                <div className="space-y-2">
                                    {top.map((p, i) => (
                                        <div key={p.productId} className="flex items-center gap-3">
                                            <div className="w-6 h-6 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-[10px] font-bold text-slate-600 dark:text-slate-400 shrink-0">
                                                {i + 1}
                                            </div>
                                            <div className="min-w-0 flex-1">
                                                <div className="text-sm font-medium text-slate-900 dark:text-white truncate">{p.productName}</div>
                                                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                                                    {Number(p.quantitySold)} sold · profit Br {fmt(p.profit)}
                                                </div>
                                            </div>
                                            <div className="text-sm font-mono text-slate-900 dark:text-white">Br {fmt(p.revenue)}</div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </Card>

                        <Card title="Payment Methods">
                            {paymentsChart.length === 0 ? <Empty msg="No payments yet." /> : (
                                <div className="h-64">
                                    <ResponsiveContainer>
                                        <PieChart>
                                            <Pie data={paymentsChart} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label={(e) => e.name}>
                                                {paymentsChart.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
                                            </Pie>
                                            <Tooltip formatter={(v) => `Br ${fmt(v)}`} />
                                        </PieChart>
                                    </ResponsiveContainer>
                                </div>
                            )}
                        </Card>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        <AlertCard icon={TrendingDown} title={`Low Stock (${lowStock.length})`} color="text-amber-600 dark:text-amber-400">
                            {lowStock.length === 0 ? (
                                <p className="text-sm text-slate-500 dark:text-slate-400 py-4 text-center">All products are well stocked.</p>
                            ) : (
                                <div className="space-y-1.5 max-h-64 overflow-y-auto">
                                    {lowStock.map((i) => (
                                        <div key={i.productId} className="flex justify-between text-sm py-1.5 border-b border-slate-100 dark:border-slate-800 last:border-0">
                                            <span className="text-slate-700 dark:text-slate-300 truncate">{i.productName}</span>
                                            <span className={`font-mono font-medium ${i.status === "Out" ? "text-red-600 dark:text-red-400" : "text-amber-600 dark:text-amber-400"}`}>
                                                {Number(i.quantityOnHand)} / {Number(i.reorderLevel)}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </AlertCard>

                        <AlertCard icon={Package} title={`Expiring Soon (${expiring.length})`} color="text-orange-600 dark:text-orange-400">
                            {expiring.length === 0 ? (
                                <p className="text-sm text-slate-500 dark:text-slate-400 py-4 text-center">No batches expiring within 7 days.</p>
                            ) : (
                                <div className="space-y-1.5 max-h-64 overflow-y-auto">
                                    {expiring.map((b) => (
                                        <div key={b.id} className="flex justify-between text-sm py-1.5 border-b border-slate-100 dark:border-slate-800 last:border-0">
                                            <div className="min-w-0 flex-1">
                                                <div className="text-slate-700 dark:text-slate-300 truncate">{b.productName}</div>
                                                <div className="text-[10px] text-slate-500 dark:text-slate-400">
                                                    {b.daysUntilExpiry < 0 ? `Expired ${Math.abs(b.daysUntilExpiry)}d ago` : `${b.daysUntilExpiry}d left`}
                                                </div>
                                            </div>
                                            <span className={`font-mono font-medium ${b.status === "Expired" ? "text-red-600 dark:text-red-400" : "text-orange-600 dark:text-orange-400"}`}>
                                                {Number(b.quantityRemaining)}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </AlertCard>
                    </div>
                </>
            )}
        </div>
    );
}

/* =================== INVENTORY TAB =================== */

function InventoryTab() {
    const [fromDate, setFromDate] = useState(daysAgo(6));
    const [toDate, setToDate] = useState(todayStr());

    const [valuation, setValuation] = useState(null);
    const [movement, setMovement] = useState(null);
    const [turnover, setTurnover] = useState(null);
    const [shrinkage, setShrinkage] = useState(null);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    async function load() {
        setLoading(true); setError("");
        try {
            const [v, m, t, s] = await Promise.all([
                reportsService.stockValuation(),
                reportsService.inventoryMovement(fromDate, toDate),
                reportsService.stockTurnover(fromDate, toDate, 10),
                reportsService.shrinkage(fromDate, toDate),
            ]);
            setValuation(v); setMovement(m); setTurnover(t); setShrinkage(s);
        } catch (err) {
            setError(err?.response?.data?.message || "Could not load inventory reports.");
        } finally { setLoading(false); }
    }

    useEffect(() => { load(); }, [fromDate, toDate]);

    function quick(r) {
        if (r === "today") { setFromDate(todayStr()); setToDate(todayStr()); }
        else if (r === "week") { setFromDate(daysAgo(6)); setToDate(todayStr()); }
        else if (r === "month") { setFromDate(daysAgo(29)); setToDate(todayStr()); }
    }

    const movementChart = useMemo(() =>
        (movement?.daily || []).map((d) => ({
            date: new Date(d.date).toLocaleDateString(undefined, { month: "short", day: "numeric" }),
            In: Number(d.in),
            Out: Number(d.out),
        })), [movement]);

    return (
        <div className="space-y-6">
            <RangePicker
                from={fromDate} to={toDate}
                setFrom={setFromDate} setTo={setToDate}
                onQuick={quick}
            />

            {error && <ErrorBanner msg={error} />}

            {loading ? <Loading /> : (
                <>
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                        <Stat icon={Boxes} label="Total SKUs" value={valuation?.totalProducts || 0} color="text-blue-600 dark:text-blue-400" />
                        <Stat icon={Package} label="Units On Hand" value={Number(valuation?.totalUnits || 0).toFixed(0)} color="text-purple-600 dark:text-purple-400" />
                        <Stat icon={DollarSign} label="Stock Value (Cost)" value={`Br ${fmt(valuation?.valueAtCost)}`} color="text-emerald-600 dark:text-emerald-400" />
                        <Stat icon={TrendingUp} label="Potential Profit" value={`Br ${fmt(valuation?.potentialProfit)}`} sub={`Retail: Br ${fmt(valuation?.valueAtRetail)}`} color="text-amber-600 dark:text-amber-400" />
                    </div>

                    <Card title="Stock Movement" icon={BarChart3}>
                        {movementChart.length === 0 ? <Empty msg="No movements in this range." /> : (
                            <div className="h-64">
                                <ResponsiveContainer>
                                    <LineChart data={movementChart}>
                                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                                        <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                                        <YAxis tick={{ fontSize: 11 }} tickFormatter={fmtShort} />
                                        <Tooltip />
                                        <Legend />
                                        <Line type="monotone" dataKey="In" stroke="#10b981" strokeWidth={2} dot={{ r: 3 }} />
                                        <Line type="monotone" dataKey="Out" stroke="#ef4444" strokeWidth={2} dot={{ r: 3 }} />
                                    </LineChart>
                                </ResponsiveContainer>
                            </div>
                        )}
                    </Card>

                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                        <Stat icon={TrendingUp} label="Total In" value={Number(movement?.totalIn || 0).toFixed(0)} color="text-emerald-600 dark:text-emerald-400" />
                        <Stat icon={TrendingDown} label="Total Out" value={Number(movement?.totalOut || 0).toFixed(0)} color="text-red-600 dark:text-red-400" />
                        <Stat icon={Undo2} label="Net Change" value={Number(movement?.netChange || 0).toFixed(0)} color="text-blue-600 dark:text-blue-400" />
                        <Stat icon={AlertCircle} label="Shrinkage" value={`Br ${fmt(shrinkage?.totalShrinkage)}`} sub={`${shrinkage?.wastedCount || 0} wasted · ${shrinkage?.expiredCount || 0} expired`} color="text-red-600 dark:text-red-400" />
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        <Card title="Fast Movers">
                            {turnover?.fastMovers?.length === 0 ? <Empty msg="No sales in this range." /> : (
                                <div className="space-y-2">
                                    {turnover.fastMovers.map((p, i) => (
                                        <div key={p.productId} className="flex items-center gap-3 text-sm">
                                            <div className="w-6 h-6 rounded-full bg-emerald-100 dark:bg-emerald-500/20 flex items-center justify-center text-[10px] font-bold text-emerald-700 dark:text-emerald-400 shrink-0">
                                                {i + 1}
                                            </div>
                                            <div className="min-w-0 flex-1">
                                                <div className="text-slate-900 dark:text-white truncate">{p.productName}</div>
                                                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                                                    Stock: {Number(p.currentStock)}
                                                </div>
                                            </div>
                                            <div className="font-mono text-slate-900 dark:text-white">
                                                {Number(p.quantitySold)} sold
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </Card>

                        <Card title="Slow Movers">
                            {turnover?.slowMovers?.length === 0 ? <Empty msg="No data." /> : (
                                <div className="space-y-2">
                                    {turnover.slowMovers.map((p) => (
                                        <div key={p.productId} className="flex items-center gap-3 text-sm">
                                            <div className="min-w-0 flex-1">
                                                <div className="text-slate-900 dark:text-white truncate">{p.productName}</div>
                                                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                                                    Stock: {Number(p.currentStock)}
                                                </div>
                                            </div>
                                            <div className={`font-mono ${Number(p.quantitySold) === 0 ? "text-red-600 dark:text-red-400" : "text-amber-600 dark:text-amber-400"}`}>
                                                {Number(p.quantitySold)} sold
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </Card>
                    </div>

                    {/* Valuation by category */}
                    <Card title="Stock Value by Category">
                        {valuation?.byCategory?.length === 0 ? <Empty msg="No stock." /> : (
                            <div className="overflow-x-auto">
                                <table className="w-full text-sm">
                                    <thead className="bg-slate-50 dark:bg-slate-800/50 text-xs uppercase text-slate-500 dark:text-slate-400">
                                        <tr>
                                            <th className="text-left px-3 py-2 font-medium">Category</th>
                                            <th className="text-right px-3 py-2 font-medium">SKUs</th>
                                            <th className="text-right px-3 py-2 font-medium">Units</th>
                                            <th className="text-right px-3 py-2 font-medium">Cost</th>
                                            <th className="text-right px-3 py-2 font-medium">Retail</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                                        {valuation.byCategory.map((c) => (
                                            <tr key={c.categoryId}>
                                                <td className="px-3 py-2 text-slate-900 dark:text-white">{c.categoryName}</td>
                                                <td className="px-3 py-2 text-right text-slate-600 dark:text-slate-400">{c.productCount}</td>
                                                <td className="px-3 py-2 text-right text-slate-600 dark:text-slate-400">{Number(c.units)}</td>
                                                <td className="px-3 py-2 text-right text-slate-600 dark:text-slate-400 font-mono">Br {fmt(c.valueAtCost)}</td>
                                                <td className="px-3 py-2 text-right font-medium text-slate-900 dark:text-white font-mono">Br {fmt(c.valueAtRetail)}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </Card>
                </>
            )}
        </div>
    );
}
/* =================== CUSTOMERS TAB =================== */

function CustomersTab() {
    const [fromDate, setFromDate] = useState(daysAgo(29));
    const [toDate, setToDate] = useState(todayStr());
    const [inactiveDays, setInactiveDays] = useState(30);

    const [top, setTop] = useState([]);
    const [summary, setSummary] = useState(null);
    const [inactive, setInactive] = useState([]);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    async function load() {
        setLoading(true); setError("");
        try {
            const [t, s, i] = await Promise.all([
                reportsService.topCustomers(fromDate, toDate, 10),
                reportsService.customerSummary(fromDate, toDate),
                reportsService.inactiveCustomers(inactiveDays),
            ]);
            setTop(t); setSummary(s); setInactive(i);
        } catch (err) {
            setError(err?.response?.data?.message || "Could not load customer reports.");
        } finally { setLoading(false); }
    }

    useEffect(() => { load(); }, [fromDate, toDate, inactiveDays]);

    function quick(r) {
        if (r === "today") { setFromDate(todayStr()); setToDate(todayStr()); }
        else if (r === "week") { setFromDate(daysAgo(6)); setToDate(todayStr()); }
        else if (r === "month") { setFromDate(daysAgo(29)); setToDate(todayStr()); }
    }

    const newChart = useMemo(() =>
        (summary?.newByDay || []).map((d) => ({
            date: new Date(d.date).toLocaleDateString(undefined, { month: "short", day: "numeric" }),
            new: Number(d.count),
        })), [summary]);

    return (
        <div className="space-y-6">
            <RangePicker
                from={fromDate} to={toDate}
                setFrom={setFromDate} setTo={setToDate}
                onQuick={quick}
            />

            {error && <ErrorBanner msg={error} />}

            {loading ? <Loading /> : (
                <>
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                        <Stat icon={Users} label="Total Customers" value={summary?.totalCustomers || 0} color="text-blue-600 dark:text-blue-400" />
                        <Stat icon={TrendingUp} label="New (period)" value={summary?.newCustomers || 0} color="text-emerald-600 dark:text-emerald-400" />
                        <Stat icon={ShoppingCart} label="Repeat Buyers" value={summary?.repeatCustomers || 0} sub={`One-time: ${summary?.oneTimeCustomers || 0}`} color="text-purple-600 dark:text-purple-400" />
                        <Stat icon={DollarSign} label="Avg Spend / Customer" value={`Br ${fmt(summary?.averageSpendPerCustomer)}`} color="text-amber-600 dark:text-amber-400" />
                    </div>

                    <Card title="New Customers over time" icon={BarChart3}>
                        {newChart.length === 0 ? <Empty msg="No new customers in this range." /> : (
                            <div className="h-56">
                                <ResponsiveContainer>
                                    <BarChart data={newChart}>
                                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                                        <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                                        <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                                        <Tooltip formatter={(v) => [v, "New customers"]} />
                                        <Bar dataKey="new" fill="#3b82f6" radius={[6, 6, 0, 0]} />
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>
                        )}
                    </Card>

                    <Card title="Top Customers" icon={Users}>
                        {top.length === 0 ? <Empty msg="No customer purchases in this range." /> : (
                            <div className="overflow-x-auto">
                                <table className="w-full text-sm">
                                    <thead className="bg-slate-50 dark:bg-slate-800/50 text-xs uppercase text-slate-500 dark:text-slate-400">
                                        <tr>
                                            <th className="text-left px-3 py-2 font-medium">Customer</th>
                                            <th className="text-left px-3 py-2 font-medium">Phone</th>
                                            <th className="text-right px-3 py-2 font-medium">Orders</th>
                                            <th className="text-right px-3 py-2 font-medium">Revenue</th>
                                            <th className="text-right px-3 py-2 font-medium">Avg Ticket</th>
                                            <th className="text-right px-3 py-2 font-medium">Credit</th>
                                            <th className="text-right px-3 py-2 font-medium">Last Order</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                                        {top.map((c) => (
                                            <tr key={c.customerId}>
                                                <td className="px-3 py-2 font-medium text-slate-900 dark:text-white">{c.customerName}</td>
                                                <td className="px-3 py-2 text-slate-600 dark:text-slate-400 font-mono text-xs">{c.phoneNumber || "—"}</td>
                                                <td className="px-3 py-2 text-right text-slate-600 dark:text-slate-400">{c.orders}</td>
                                                <td className="px-3 py-2 text-right font-medium text-slate-900 dark:text-white font-mono">Br {fmt(c.revenue)}</td>
                                                <td className="px-3 py-2 text-right text-slate-600 dark:text-slate-400 font-mono">Br {fmt(c.averageTicket)}</td>
                                                <td className={`px-3 py-2 text-right font-mono ${Number(c.outstandingCredit) > 0 ? "text-amber-600 dark:text-amber-400 font-semibold" : "text-slate-600 dark:text-slate-400"}`}>
                                                    {Number(c.outstandingCredit) > 0 ? `Br ${fmt(c.outstandingCredit)}` : "—"}
                                                </td>
                                                <td className="px-3 py-2 text-right text-slate-500 dark:text-slate-400 text-xs">
                                                    {c.lastOrderDate ? new Date(c.lastOrderDate).toLocaleDateString() : "—"}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </Card>

                    <Card title={`Inactive Customers (no purchase in ${inactiveDays} days)`} icon={UserMinus}>
                        <div className="mb-3 flex items-center gap-2">
                            <span className="text-xs text-slate-500 dark:text-slate-400">Inactive for</span>
                            <select
                                value={inactiveDays}
                                onChange={(e) => setInactiveDays(Number(e.target.value))}
                                className="px-2 py-1 rounded-lg text-xs bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                            >
                                <option value={30}>30 days</option>
                                <option value={60}>60 days</option>
                                <option value={90}>90 days</option>
                                <option value={180}>180 days</option>
                            </select>
                            <span className="text-xs text-slate-500 dark:text-slate-400 ml-auto">
                                {inactive.length} customer{inactive.length === 1 ? "" : "s"}
                            </span>
                        </div>

                        {inactive.length === 0 ? (
                            <Empty msg="Everyone has purchased recently." />
                        ) : (
                            <div className="overflow-x-auto max-h-96">
                                <table className="w-full text-sm">
                                    <thead className="bg-slate-50 dark:bg-slate-800/50 text-xs uppercase text-slate-500 dark:text-slate-400 sticky top-0">
                                        <tr>
                                            <th className="text-left px-3 py-2 font-medium">Customer</th>
                                            <th className="text-left px-3 py-2 font-medium">Phone</th>
                                            <th className="text-right px-3 py-2 font-medium">Total Orders</th>
                                            <th className="text-right px-3 py-2 font-medium">Revenue</th>
                                            <th className="text-right px-3 py-2 font-medium">Last Order</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                                        {inactive.map((c) => (
                                            <tr key={c.id}>
                                                <td className="px-3 py-2 text-slate-900 dark:text-white">{c.name}</td>
                                                <td className="px-3 py-2 text-slate-600 dark:text-slate-400 font-mono text-xs">{c.phoneNumber || "—"}</td>
                                                <td className="px-3 py-2 text-right text-slate-600 dark:text-slate-400">{c.totalOrders}</td>
                                                <td className="px-3 py-2 text-right font-mono text-slate-600 dark:text-slate-400">Br {fmt(c.totalRevenue)}</td>
                                                <td className="px-3 py-2 text-right text-slate-500 dark:text-slate-400 text-xs">
                                                    {c.lastOrder ? new Date(c.lastOrder).toLocaleDateString() : "Never"}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </Card>
                </>
            )}
        </div>
    );
}
/* =================== SUPPLIERS TAB =================== */

function SuppliersTab() {
    const [fromDate, setFromDate] = useState(daysAgo(29));
    const [toDate, setToDate] = useState(todayStr());
    const [inactiveDays, setInactiveDays] = useState(30);

    const [top, setTop] = useState([]);
    const [summary, setSummary] = useState(null);
    const [inactive, setInactive] = useState([]);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    async function load() {
        setLoading(true); setError("");
        try {
            const [t, s, i] = await Promise.all([
                reportsService.topSuppliers(fromDate, toDate, 10),
                reportsService.supplierSummary(fromDate, toDate),
                reportsService.inactiveSuppliers(inactiveDays),
            ]);
            setTop(t); setSummary(s); setInactive(i);
        } catch (err) {
            setError(err?.response?.data?.message || "Could not load supplier reports.");
        } finally { setLoading(false); }
    }

    useEffect(() => { load(); }, [fromDate, toDate, inactiveDays]);

    function quick(r) {
        if (r === "today") { setFromDate(todayStr()); setToDate(todayStr()); }
        else if (r === "week") { setFromDate(daysAgo(6)); setToDate(todayStr()); }
        else if (r === "month") { setFromDate(daysAgo(29)); setToDate(todayStr()); }
    }

    const chart = useMemo(() =>
        (summary?.byDay || []).map((d) => ({
            date: new Date(d.date).toLocaleDateString(undefined, { month: "short", day: "numeric" }),
            spend: Number(d.spend),
            count: Number(d.count),
        })), [summary]);

    return (
        <div className="space-y-6">
            <RangePicker
                from={fromDate} to={toDate}
                setFrom={setFromDate} setTo={setToDate}
                onQuick={quick}
            />

            {error && <ErrorBanner msg={error} />}

            {loading ? <Loading /> : (
                <>
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                        <Stat icon={Truck} label="Total Suppliers" value={summary?.totalSuppliers || 0} color="text-blue-600 dark:text-blue-400" />
                        <Stat icon={TrendingUp} label="Active (period)" value={summary?.activeSuppliers || 0} sub={`New: ${summary?.newSuppliers || 0}`} color="text-emerald-600 dark:text-emerald-400" />
                        <Stat icon={DollarSign} label="Total Spend" value={`Br ${fmt(summary?.totalSpend)}`} sub={`${summary?.totalPurchases || 0} purchases`} color="text-purple-600 dark:text-purple-400" />
                        <Stat icon={AlertCircle} label="Pending POs" value={summary?.pendingOrders || 0} sub={`Value: Br ${fmt(summary?.pendingValue)}`} color="text-amber-600 dark:text-amber-400" />
                    </div>

                    <Card title="Purchases over time" icon={BarChart3}>
                        {chart.length === 0 ? <Empty msg="No purchases in this range." /> : (
                            <div className="h-56">
                                <ResponsiveContainer>
                                    <BarChart data={chart}>
                                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                                        <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                                        <YAxis tick={{ fontSize: 11 }} tickFormatter={fmtShort} />
                                        <Tooltip formatter={(v) => [`Br ${fmt(v)}`, "Spend"]} />
                                        <Bar dataKey="spend" fill="#8b5cf6" radius={[6, 6, 0, 0]} />
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>
                        )}
                    </Card>

                    <Card title="Top Suppliers" icon={Truck}>
                        {top.length === 0 ? <Empty msg="No supplier purchases in this range." /> : (
                            <div className="overflow-x-auto">
                                <table className="w-full text-sm">
                                    <thead className="bg-slate-50 dark:bg-slate-800/50 text-xs uppercase text-slate-500 dark:text-slate-400">
                                        <tr>
                                            <th className="text-left px-3 py-2 font-medium">Supplier</th>
                                            <th className="text-left px-3 py-2 font-medium">Phone</th>
                                            <th className="text-right px-3 py-2 font-medium">Orders</th>
                                            <th className="text-right px-3 py-2 font-medium">Spend</th>
                                            <th className="text-right px-3 py-2 font-medium">Avg Order</th>
                                            <th className="text-right px-3 py-2 font-medium">Pending</th>
                                            <th className="text-right px-3 py-2 font-medium">Last Order</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                                        {top.map((s) => (
                                            <tr key={s.supplierId}>
                                                <td className="px-3 py-2 font-medium text-slate-900 dark:text-white">{s.supplierName}</td>
                                                <td className="px-3 py-2 text-slate-600 dark:text-slate-400 font-mono text-xs">{s.phoneNumber || "—"}</td>
                                                <td className="px-3 py-2 text-right text-slate-600 dark:text-slate-400">{s.orders}</td>
                                                <td className="px-3 py-2 text-right font-medium text-slate-900 dark:text-white font-mono">Br {fmt(s.spend)}</td>
                                                <td className="px-3 py-2 text-right text-slate-600 dark:text-slate-400 font-mono">Br {fmt(s.averageOrder)}</td>
                                                <td className={`px-3 py-2 text-right font-mono ${Number(s.pendingOrders) > 0 ? "text-amber-600 dark:text-amber-400 font-semibold" : "text-slate-600 dark:text-slate-400"}`}>
                                                    {s.pendingOrders > 0 ? s.pendingOrders : "—"}
                                                </td>
                                                <td className="px-3 py-2 text-right text-slate-500 dark:text-slate-400 text-xs">
                                                    {s.lastOrderDate ? new Date(s.lastOrderDate).toLocaleDateString() : "—"}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </Card>

                    <Card title={`Inactive Suppliers (no purchase in ${inactiveDays} days)`} icon={Truck}>
                        <div className="mb-3 flex items-center gap-2">
                            <span className="text-xs text-slate-500 dark:text-slate-400">Inactive for</span>
                            <select
                                value={inactiveDays}
                                onChange={(e) => setInactiveDays(Number(e.target.value))}
                                className="px-2 py-1 rounded-lg text-xs bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                            >
                                <option value={30}>30 days</option>
                                <option value={60}>60 days</option>
                                <option value={90}>90 days</option>
                                <option value={180}>180 days</option>
                            </select>
                            <span className="text-xs text-slate-500 dark:text-slate-400 ml-auto">
                                {inactive.length} supplier{inactive.length === 1 ? "" : "s"}
                            </span>
                        </div>

                        {inactive.length === 0 ? (
                            <Empty msg="All suppliers have been used recently." />
                        ) : (
                            <div className="overflow-x-auto max-h-96">
                                <table className="w-full text-sm">
                                    <thead className="bg-slate-50 dark:bg-slate-800/50 text-xs uppercase text-slate-500 dark:text-slate-400 sticky top-0">
                                        <tr>
                                            <th className="text-left px-3 py-2 font-medium">Supplier</th>
                                            <th className="text-left px-3 py-2 font-medium">Phone</th>
                                            <th className="text-right px-3 py-2 font-medium">Total Orders</th>
                                            <th className="text-right px-3 py-2 font-medium">Lifetime Spend</th>
                                            <th className="text-right px-3 py-2 font-medium">Last Order</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                                        {inactive.map((s) => (
                                            <tr key={s.id}>
                                                <td className="px-3 py-2 text-slate-900 dark:text-white">{s.name}</td>
                                                <td className="px-3 py-2 text-slate-600 dark:text-slate-400 font-mono text-xs">{s.phoneNumber || "—"}</td>
                                                <td className="px-3 py-2 text-right text-slate-600 dark:text-slate-400">{s.totalOrders}</td>
                                                <td className="px-3 py-2 text-right font-mono text-slate-600 dark:text-slate-400">Br {fmt(s.totalSpend)}</td>
                                                <td className="px-3 py-2 text-right text-slate-500 dark:text-slate-400 text-xs">
                                                    {s.lastOrder ? new Date(s.lastOrder).toLocaleDateString() : "Never"}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </Card>
                </>
            )}
        </div>
    );
}
/* =================== EXPENSES TAB =================== */

function ExpensesTab() {
    const [fromDate, setFromDate] = useState(daysAgo(29));
    const [toDate, setToDate] = useState(todayStr());
    const [items, setItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    async function load() {
        setLoading(true); setError("");
        try {
            const data = await expensesService.getAll();
            setItems(data);
        } catch (err) {
            setError(err?.response?.data?.message || "Could not load expenses.");
        } finally { setLoading(false); }
    }

    useEffect(() => { load(); }, [fromDate, toDate]);

    function quick(r) {
        if (r === "today") { setFromDate(todayStr()); setToDate(todayStr()); }
        else if (r === "week") { setFromDate(daysAgo(6)); setToDate(todayStr()); }
        else if (r === "month") { setFromDate(daysAgo(29)); setToDate(todayStr()); }
    }

    const filtered = useMemo(() => {
        return items.filter((i) => {
            const d = dateOnly(i.expenseDate);
            if (fromDate && d < fromDate) return false;
            if (toDate && d > toDate) return false;
            return true;
        });
    }, [items, fromDate, toDate]);

    const total = filtered.reduce((s, i) => s + Number(i.amount), 0);

    const byCategory = useMemo(() => {
        const map = {};
        for (const i of filtered) {
            map[i.category] = (map[i.category] || 0) + Number(i.amount);
        }
        return Object.entries(map)
            .map(([name, value]) => ({ name, value }))
            .sort((a, b) => b.value - a.value);
    }, [filtered]);

    const byDay = useMemo(() => {
        const map = {};
        for (const i of filtered) {
            const key = i.expenseDate.slice(0, 10);
            map[key] = (map[key] || 0) + Number(i.amount);
        }
        return Object.entries(map)
            .map(([date, amount]) => ({
                date: new Date(date).toLocaleDateString(undefined, { month: "short", day: "numeric" }),
                amount,
            }))
            .sort((a, b) => new Date(a.date) - new Date(b.date));
    }, [filtered]);

    const COLORS = ["#ef4444", "#f59e0b", "#8b5cf6", "#3b82f6", "#10b981", "#ec4899", "#06b6d4", "#64748b"];

    return (
        <div className="space-y-6">
            <RangePicker from={fromDate} to={toDate} setFrom={setFromDate} setTo={setToDate} onQuick={quick} />

            {error && <ErrorBanner msg={error} />}

            {loading ? <Loading /> : (
                <>
                    <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
                        <Stat icon={AlertCircle} label="Total Expenses" value={`Br ${fmt(total)}`} color="text-red-600 dark:text-red-400" />
                        <Stat icon={Package} label="Entries" value={filtered.length} color="text-blue-600 dark:text-blue-400" />
                        <Stat
                            icon={TrendingDown}
                            label="Avg / Entry"
                            value={`Br ${fmt(filtered.length ? total / filtered.length : 0)}`}
                            color="text-purple-600 dark:text-purple-400"
                        />
                    </div>

                    <Card title="Expenses over time" icon={BarChart3}>
                        {byDay.length === 0 ? <Empty msg="No expenses in this range." /> : (
                            <div className="h-56">
                                <ResponsiveContainer>
                                    <BarChart data={byDay}>
                                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                                        <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                                        <YAxis tick={{ fontSize: 11 }} tickFormatter={fmtShort} />
                                        <Tooltip formatter={(v) => [`Br ${fmt(v)}`, "Amount"]} />
                                        <Bar dataKey="amount" fill="#ef4444" radius={[6, 6, 0, 0]} />
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>
                        )}
                    </Card>

                    <Card title="By Category">
                        {byCategory.length === 0 ? <Empty msg="No expenses in this range." /> : (
                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                                <div className="h-64">
                                    <ResponsiveContainer>
                                        <PieChart>
                                            <Pie
                                                data={byCategory}
                                                dataKey="value"
                                                nameKey="name"
                                                cx="50%"
                                                cy="50%"
                                                outerRadius={80}
                                                label={(e) => e.name}
                                            >
                                                {byCategory.map((_, i) => (
                                                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                                                ))}
                                            </Pie>
                                            <Tooltip formatter={(v) => `Br ${fmt(v)}`} />
                                        </PieChart>
                                    </ResponsiveContainer>
                                </div>
                                <div className="space-y-2">
                                    {byCategory.map((c, i) => (
                                        <div key={c.name} className="flex items-center gap-3 text-sm">
                                            <span
                                                className="w-3 h-3 rounded-full shrink-0"
                                                style={{ background: COLORS[i % COLORS.length] }}
                                            />
                                            <span className="flex-1 text-slate-700 dark:text-slate-300">{c.name}</span>
                                            <span className="font-mono font-medium text-slate-900 dark:text-white">
                                                Br {fmt(c.value)}
                                            </span>
                                            <span className="text-[11px] text-slate-500 dark:text-slate-400 w-12 text-right">
                                                {total > 0 ? ((c.value / total) * 100).toFixed(0) : 0}%
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </Card>
                </>
            )}
        </div>
    );
}


/* =================== SHARED COMPONENTS =================== */

function RangePicker({ from, to, setFrom, setTo, onQuick }) {
    return (
        <div className="flex flex-wrap gap-2 items-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-2">
            <Calendar size={14} className="text-slate-400" />
            <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className={dateCls} />
            <span className="text-slate-400 text-xs">to</span>
            <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className={dateCls} />
            <div className="flex gap-1 ml-1">
                <QuickBtn label="Today" onClick={() => onQuick("today")} />
                <QuickBtn label="7d" onClick={() => onQuick("week")} />
                <QuickBtn label="30d" onClick={() => onQuick("month")} />
            </div>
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

function Card({ title, icon: Icon, children }) {
    return (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
            <div className="flex items-center gap-2 mb-4">
                {Icon && <Icon size={16} className="text-emerald-600 dark:text-emerald-400" />}
                <h3 className="font-semibold text-slate-900 dark:text-white">{title}</h3>
            </div>
            {children}
        </div>
    );
}

function AlertCard({ icon: Icon, title, color, children }) {
    return (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
            <div className="flex items-center gap-2 mb-4">
                <Icon size={16} className={color} />
                <h3 className="font-semibold text-slate-900 dark:text-white">{title}</h3>
            </div>
            {children}
        </div>
    );
}

function QuickBtn({ label, onClick }) {
    return (
        <button type="button" onClick={onClick}
            className="px-2.5 py-1 rounded-lg text-xs font-medium border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition">
            {label}
        </button>
    );
}

function Loading() {
    return (
        <div className="flex items-center justify-center py-16 text-slate-500 dark:text-slate-400">
            <Loader2 className="animate-spin mr-2" size={20} /> Loading...
        </div>
    );
}

function Empty({ msg }) {
    return <p className="text-sm text-slate-500 dark:text-slate-400 py-8 text-center">{msg}</p>;
}

function ErrorBanner({ msg }) {
    return (
        <div className="flex items-start gap-2 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/40 text-red-700 dark:text-red-300 text-sm rounded-lg px-4 py-3">
            <AlertCircle size={16} className="shrink-0 mt-0.5" />
            <span>{msg}</span>
        </div>
    );
}

const dateCls =
    "px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-300 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm";