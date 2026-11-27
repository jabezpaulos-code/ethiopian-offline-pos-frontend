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
    X,
    LogOut,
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
    const { user, hasPermission, logout } = useAuth();

    return (
        <>
            {/* Backdrop — mobile only */}
            {mobileOpen && (
                <div
                    className="lg:hidden fixed inset-0 bg-black/50 z-40 animate-fade-in"
                    onClick={onClose}
                />
            )}

            <aside
                className={[
                    "w-64 shrink-0 h-screen flex flex-col",
                    "bg-navy dark:bg-[#0A1628]",
                    "fixed lg:sticky top-0 left-0 z-50 lg:z-0 transition-transform duration-200",
                    mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0",
                ].join(" ")}
            >
                {/* Brand header */}
                <div className="h-16 flex items-center justify-between px-5 border-b border-white/10">
                    <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-[var(--radius-md)] bg-cyan flex items-center justify-center text-white font-bold text-sm">
                            P
                        </div>
                        <div>
                            <div className="text-sm font-bold text-white leading-tight">
                                POS System
                            </div>
                            <div className="text-[10px] text-soft-blue/60 leading-tight">
                                v0.1 dev
                            </div>
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        className="lg:hidden w-8 h-8 rounded-[var(--radius-sm)] flex items-center justify-center text-soft-blue/60 hover:text-white hover:bg-white/10 transition"
                        aria-label="Close menu"
                    >
                        <X size={18} />
                    </button>
                </div>

                {/* Navigation */}
                <nav className="flex-1 overflow-y-auto px-2.5 py-3">
                    {sections.map((section) => {
                        const visibleItems = section.items.filter(
                            (item) => !item.permission || hasPermission(item.permission)
                        );

                        if (visibleItems.length === 0) return null;

                        return (
                            <div key={section.title} className="mb-4">
                                <div className="px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-soft-blue/40">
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
                                                            "flex items-center gap-3 px-3 py-2 rounded-[var(--radius-md)] text-sm transition-colors duration-150",
                                                            item.soon
                                                                ? "cursor-not-allowed text-soft-blue/30"
                                                                : isActive
                                                                ? "bg-cyan/15 text-cyan font-medium"
                                                                : "text-soft-blue/70 hover:text-white hover:bg-white/8",
                                                        ].join(" ")
                                                    }
                                                >
                                                    <Icon size={16} />
                                                    <span className="flex-1">{item.label}</span>
                                                    {item.soon && (
                                                        <span className="text-[9px] px-1.5 py-0.5 rounded bg-white/5 text-soft-blue/40">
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
                <div className="border-t border-white/10 p-3">
                    <div className="flex items-center gap-3 px-2 py-1.5">
                        <div className="w-8 h-8 rounded-full bg-dark-blue flex items-center justify-center text-xs font-semibold text-soft-blue">
                            {(user?.fullName || user?.username || "?")
                                .charAt(0)
                                .toUpperCase()}
                        </div>
                        <div className="min-w-0 flex-1">
                            <div className="text-xs font-medium text-white truncate">
                                {user?.fullName || user?.username}
                            </div>
                            <div className="text-[10px] text-soft-blue/50 truncate">
                                {user?.role}
                            </div>
                        </div>
                        <button
                            onClick={logout}
                            title="Log out"
                            className="w-7 h-7 rounded-[var(--radius-sm)] flex items-center justify-center text-soft-blue/40 hover:text-error hover:bg-white/5 transition"
                        >
                            <LogOut size={14} />
                        </button>
                    </div>
                </div>
            </aside>
        </>
    );
}