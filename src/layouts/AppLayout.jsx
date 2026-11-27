import { useEffect, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import Header from "../components/Header";

const pageTitles = {
    "/dashboard": "Dashboard",
    "/products": "Products",
    "/categories": "Categories",
    "/units": "Units",
    "/brands": "Brands",
    "/users": "Users",
    "/settings": "Settings",
    "/backup": "Backup & Restore",
    "/pos": "POS",
    "/sales": "Sales History",
    "/purchases": "Purchases",
    "/inventory": "Inventory",
    "/customers": "Customers",
    "/suppliers": "Suppliers",
    "/reports": "Reports",
    "/expenses": "Expenses",
    "/audit-logs": "Audit Logs",
    "/settings/account": "My Account",
    "/settings/users": "Users",
};

export default function AppLayout() {
    const { pathname } = useLocation();
    const title = pageTitles[pathname] || "POS System";
    const isPOS = pathname === "/pos";

    const [sidebarOpen, setSidebarOpen] = useState(false);

    useEffect(() => {
        setSidebarOpen(false);
    }, [pathname]);

    return (
        <div className="min-h-screen flex bg-surface dark:bg-[#0B1121]">
            <Sidebar
                mobileOpen={sidebarOpen}
                onClose={() => setSidebarOpen(false)}
            />
            <div className="flex-1 flex flex-col min-w-0">
                <Header
                    title={title}
                    onMenuClick={() => setSidebarOpen(true)}
                />
                <main className={[
                    "flex-1 overflow-x-hidden",
                    isPOS ? "p-2 sm:p-3" : "p-3 sm:p-6",
                ].join(" ")}>
                    <Outlet />
                </main>
            </div>
        </div>
    );
}