import { useAuth } from "../contexts/AuthContext";

export default function DashboardPage() {
    const { user } = useAuth();

    const stats = [
        { label: "Total Sales Today", value: "ETB 0.00", color: "text-emerald-600 dark:text-emerald-400" },
        { label: "Products", value: "0", color: "text-blue-600 dark:text-blue-400" },
        { label: "Low Stock Items", value: "0", color: "text-amber-600 dark:text-amber-400" },
        { label: "Customers", value: "0", color: "text-purple-600 dark:text-purple-400" },
    ];

    return (
        <div className="space-y-6">
            <div>
                <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
                    Welcome back, {user?.fullName || user?.username}
                </h2>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                    Here's an overview of your business today.
                </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {stats.map((s) => (
                    <div
                        key={s.label}
                        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5"
                    >
                        <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                            {s.label}
                        </div>
                        <div className={`text-2xl font-bold mt-2 ${s.color}`}>
                            {s.value}
                        </div>
                    </div>
                ))}
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
                <h3 className="font-semibold text-slate-900 dark:text-white mb-2">
                    Getting started
                </h3>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                    Statistic cards will show real data once the Reports API is built.
                    For now, this is a placeholder dashboard.
                </p>
            </div>
        </div>
    );
}