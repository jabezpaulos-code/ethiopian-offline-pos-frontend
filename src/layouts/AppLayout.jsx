import { Outlet, useLocation } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import Header from "../components/Header";

const pageTitles = {
    "/dashboard": "Dashboard",
    "/products": "Products",
    "/categories": "Categories",
    "/units": "Units",
    "/users": "Users",
    "/settings": "Settings",   
    "/backup": "Backup & Restore",
    "/sales": "Sales",
    "/purchases": "Purchases",
    "/inventory": "Inventory",
    "/customers": "Customers",
    "/suppliers": "Suppliers",
    "/reports": "Reports",
    "/brands": "Brands",
    
    
};

export default function AppLayout() {
    const { pathname } = useLocation();
    const title = pageTitles[pathname] || "POS System";

    return (
        <div className="min-h-screen flex bg-slate-50 dark:bg-slate-950">
            <Sidebar />
            <div className="flex-1 flex flex-col min-w-0">
                <Header title={title} />
                <main className="flex-1 p-6 overflow-x-hidden">
                    <Outlet />
                </main>
            </div>
        </div>
    );
}
