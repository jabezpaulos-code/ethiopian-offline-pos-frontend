import { useEffect, useState } from "react";
import { useAuth } from "../contexts/AuthContext";
import { inventoryService } from "../services/inventoryService";
import { productsService } from "../services/productsService";
import { customersService } from "../services/customersService";
import {
    TrendingUp, Package, AlertTriangle, Users, CalendarClock, Loader2,
} from "lucide-react";

export default function DashboardPage() {
    const { user } = useAuth();
    const [loading, setLoading] = useState(true);
    const [stats, setStats] = useState({
        products: 0,
        customers: 0,
        lowStock: 0,
        outOfStock: 0,
        expiring: 0,
    });
    const [error, setError] = useState("");

    useEffect(() => {
        let cancelled = false;

        async function safe(promise, fallback) {
            try { return await promise; }
            catch { return fallback; }
        }

        async function load() {
            // Each call is wrapped so a 403 in one section doesn't kill the whole dashboard
            const [products, customers, inventory] = await Promise.all([
                safe(productsService.getAll(), []),
                safe(customersService.getAll(), []),
                safe(inventoryService.getAll(), []),
            ]);

            if (cancelled) return;

            setStats({
                products: products.length,
                customers: customers.length,
                lowStock: inventory.filter((i) => i.stockStatus === "low").length,
                outOfStock: inventory.filter((i) => i.stockStatus === "out").length,
                expiring: inventory.filter(
                    (i) => i.expiryStatus === "critical" ||
                           i.expiryStatus === "warning" ||
                           i.expiryStatus === "expired"
                ).length,
            });

            setLoading(false);
        }

        load();
        return () => { cancelled = true; };
    }, []);

    const cards = [
        {
            label: "Products",
            value: stats.products,
            color: "text-blue-600 dark:text-blue-400",
            bg: "bg-blue-100 dark:bg-blue-500/10",
            icon: Package,
        },
        {
            label: "Customers",
            value: stats.customers,
            color: "text-purple-600 dark:text-purple-400",
            bg: "bg-purple-100 dark:bg-purple-500/10",
            icon: Users,
        },
        {
            label: "Low Stock",
            value: stats.lowStock,
            color: "text-amber-600 dark:text-amber-400",
            bg: "bg-amber-100 dark:bg-amber-500/10",
            icon: AlertTriangle,
        },
        {
            label: "Out of Stock",
            value: stats.outOfStock,
            color: "text-red-600 dark:text-red-400",
            bg: "bg-red-100 dark:bg-red-500/10",
            icon: AlertTriangle,
        },
        {
            label: "Expiring Soon",
            value: stats.expiring,
            color: "text-orange-600 dark:text-orange-400",
            bg: "bg-orange-100 dark:bg-orange-500/10",
            icon: CalendarClock,
        },
    ];

    return (
        <div className="space-y-6">
            <div>
                <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
                    Welcome back, {user?.fullName || user?.username}
                </h2>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                    Here's a snapshot of your business today.
                </p>
            </div>

            {error && (
                <div className="bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/40 text-red-700 dark:text-red-300 text-sm rounded-lg px-4 py-3">
                    {error}
                </div>
            )}

            {loading ? (
                <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
                    <Loader2 className="animate-spin" size={18} /> Loading...
                </div>
            ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                    {cards.map((c) => {
                        const Icon = c.icon;
                        return (
                            <div
                                key={c.label}
                                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5"
                            >
                                <div className="flex items-start justify-between">
                                    <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                                        {c.label}
                                    </div>
                                    <div className={`w-8 h-8 rounded-lg ${c.bg} flex items-center justify-center`}>
                                        <Icon size={16} className={c.color} />
                                    </div>
                                </div>
                                <div className={`text-3xl font-bold mt-2 ${c.color}`}>
                                    {c.value}
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
                <div className="flex items-center gap-2 mb-2">
                    <TrendingUp size={16} className="text-emerald-600 dark:text-emerald-400" />
                    <h3 className="font-semibold text-slate-900 dark:text-white">
                        Sales figures coming soon
                    </h3>
                </div>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                    Once we build the Sales module, this dashboard will show revenue,
                    daily sales totals, top-selling products, and more.
                </p>
            </div>
        </div>
    );
}