import { NavLink } from "react-router-dom";
import {
    LayoutDashboard,
    Package,
    Tags,
    Ruler,
    Users,
    Settings,
    ShoppingCart,
    Truck,
    BarChart3,
    Boxes,
    Database,
    Award,
    Receipt,
    Wallet,
    Shield,
    UserCircle,
} from "lucide-react";
import { useAuth } from "../contexts/AuthContext";

const sections = [
    {
        title: "Overview",
        items: [
            { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
        ],
    },
    {
        title: "Catalog",
        items: [
            { to: "/products", label: "Products", icon: Package, permission: "Products.View" },
            { to: "/categories", label: "Categories", icon: Tags, permission: "Products.View" },
            { to: "/units", label: "Units", icon: Ruler, permission: "Products.View" },
            { to: "/brands", label: "Brands", icon: Award, permission: "Products.View" },
        ],
    },
    {
        title: "Operations",
        items: [
            { to: "/pos", label: "POS", icon: ShoppingCart, permission: "Sales.Create" },
            { to: "/sales", label: "Sales History", icon: Receipt, permission: "Sales.View" },
            { to: "/purchases", label: "Purchases", icon: Truck, permission: "Purchases.View" },
            { to: "/inventory", label: "Inventory", icon: Boxes, permission: "Inventory.View" },
            { to: "/expenses", label: "Expenses", icon: Wallet, permission: "Expenses.View" },
        ],
    },
    {
        title: "People",
        items: [
            { to: "/customers", label: "Customers", icon: Users, permission: "Customers.View" },
            { to: "/suppliers", label: "Suppliers", icon: Truck, permission: "Suppliers.View" },
        ],
    },
    {
        title: "Admin",
        items: [
            { to: "/reports", label: "Reports", icon: BarChart3, permission: "Reports.View" },
            { to: "/backup", label: "Backup", icon: Database, permission: "Backup.View" },
            { to: "/audit-logs", label: "Audit Logs", icon: Shield, permission: "Audit.View" },
        ],
    },
    {
        title: "Settings",
        items: [
            { to: "/settings/account", label: "My Account", icon: UserCircle },
            { to: "/settings/users", label: "Users", icon: Users, permission: "Users.View" },
            { to: "/settings", label: "Business", icon: Settings, permission: "Settings.View" },
        ],
    },
];

export default function Sidebar({ mobileOpen = false, onClose = () => {} }) {
    const { user, hasPermission } = useAuth();

    return (
        <>
            {/* Backdrop — mobile only */}
            {mobileOpen && (
                <div
                    className="lg:hidden fixed inset-0 bg-black/50 z-40"
                    onClick={onClose}
                />
            )}

            <aside
                className={[
                    "w-64 shrink-0 h-screen bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex flex-col",
                    "fixed lg:sticky top-0 left-0 z-50 lg:z-0 transition-transform duration-200",
                    mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0",
                ].join(" ")}
            >
                {/* Brand */}
                <div className="h-16 flex items-center px-5 border-b border-slate-200 dark:border-slate-800">
                    <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-lg bg-emerald-600 flex items-center justify-center text-white font-bold">
                            P
                        </div>
                        <div>
                            <div className="text-sm font-bold text-slate-900 dark:text-white leading-tight">
                                POS System
                            </div>
                            <div className="text-[10px] text-slate-500 dark:text-slate-400 leading-tight">
                                v0.1 dev
                            </div>
                        </div>
                    </div>
                </div>

                {/* Nav */}
                <nav className="flex-1 overflow-y-auto px-2 py-3">
                    {sections.map((section) => {
                        const visibleItems = section.items.filter(
                            (item) => !item.permission || hasPermission(item.permission)
                        );

                        if (visibleItems.length === 0) return null;

                        return (
                            <div key={section.title} className="mb-4">
                                <div className="px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                                    {section.title}
                                </div>
                                <ul className="space-y-0.5 mt-1">
                                    {visibleItems.map((item) => {
                                        const Icon = item.icon;
                                        return (
                                            <li key={item.to}>
                                                <NavLink
                                                    to={item.soon ? "#" : item.to}
                                                    onClick={(e) => {
                                                        if (item.soon) {
                                                            e.preventDefault();
                                                            return;
                                                        }
                                                        onClose();
                                                    }}
                                                    className={({ isActive }) =>
                                                        [
                                                            "flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition",
                                                            item.soon
                                                                ? "cursor-not-allowed text-slate-400 dark:text-slate-600"
                                                                : isActive
                                                                ? "bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 font-medium"
                                                                : "text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800",
                                                        ].join(" ")
                                                    }
                                                >
                                                    <Icon size={16} />
                                                    <span className="flex-1">{item.label}</span>
                                                    {item.soon && (
                                                        <span className="text-[9px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
                                                            soon
                                                        </span>
                                                    )}
                                                </NavLink>
                                            </li>
                                        );
                                    })}
                                </ul>
                            </div>
                        );
                    })}
                </nav>

                {/* User footer */}
                <div className="border-t border-slate-200 dark:border-slate-800 p-3">
                    <div className="flex items-center gap-3 px-2 py-1.5">
                        <div className="w-8 h-8 rounded-full bg-slate-200 dark:bg-slate-700 flex items-center justify-center text-xs font-semibold text-slate-700 dark:text-slate-200">
                            {(user?.fullName || user?.username || "?")
                                .charAt(0)
                                .toUpperCase()}
                        </div>
                        <div className="min-w-0 flex-1">
                            <div className="text-xs font-medium text-slate-800 dark:text-slate-100 truncate">
                                {user?.fullName || user?.username}
                            </div>
                            <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                                {user?.role}
                            </div>
                        </div>
                    </div>
                </div>
            </aside>
        </>
    );
}