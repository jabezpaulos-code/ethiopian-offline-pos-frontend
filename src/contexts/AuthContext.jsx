import { createContext, useContext, useEffect, useState } from "react";
import { authService } from "../services/authService";

const AuthContext = createContext(null);

function decodeJwt(token) {
    try {
        const base64Url = token.split(".")[1];
        const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
        const json = decodeURIComponent(
            atob(base64)
                .split("")
                .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
                .join("")
        );
        return JSON.parse(json);
    } catch {
        return null;
    }
}

// Local admin on Android is the shop owner — grant all permissions.
// Role-based access control on the mobile build is a separate feature to be
// added when local user management exists.
const LOCAL_ADMIN_PERMISSIONS = [
    // Catalog
    "Products.View", "Products.Create", "Products.Edit", "Products.Delete",
    // Sales
    "Sales.View", "Sales.Create", "Sales.Refund", "Sales.Delete",
    // Purchases
    "Purchases.View", "Purchases.Create", "Purchases.Edit", "Purchases.Delete",
    // Inventory
    "Inventory.View", "Inventory.Adjust",
    // Customers
    "Customers.View", "Customers.Create", "Customers.Edit", "Customers.Delete",
    // Suppliers
    "Suppliers.View", "Suppliers.Create", "Suppliers.Edit", "Suppliers.Delete",
    // Reports
    "Reports.View",
    // Expenses
    "Expenses.View", "Expenses.Create", "Expenses.Edit", "Expenses.Delete",
    // Admin
    "Backup.View",
    "Audit.View",
    "Users.View", "Users.Create", "Users.Edit", "Users.Delete",
    "Settings.View", "Settings.Edit",
];

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [permissions, setPermissions] = useState([]);
    const [loading, setLoading] = useState(true);

    // On mount, restore session from localStorage
    useEffect(() => {
        const token = authService.getToken();
        if (token) {
            const payload = decodeJwt(token);
            if (payload) {
                setUser({
                    username: payload.unique_name || payload.name,
                    role: payload["http://schemas.microsoft.com/ws/2008/06/identity/claims/role"],
                    fullName: payload.fullName,
                });

                // Restore permissions saved at login time
                const rawPerms = localStorage.getItem("pos_permissions");
                if (rawPerms) {
                    try {
                        setPermissions(JSON.parse(rawPerms));
                    } catch {
                        setPermissions([]);
                    }
                }
            }
        }
        setLoading(false);
    }, []);

    async function login(username, password) {
        // Use the offline database instead of the API
        const { loginOffline } = await import("../services/localAuth");

        const data = await loginOffline(username, password);
        const token = data.token;

        const userInfo = {
            username: data.user.username,
            role: data.user.role,
            fullName: data.user.fullName,
        };

        authService.setSession(token, userInfo);

        // Local admin gets full permission set (see LOCAL_ADMIN_PERMISSIONS).
        localStorage.setItem("pos_permissions", JSON.stringify(LOCAL_ADMIN_PERMISSIONS));

        setUser(userInfo);
        setPermissions(LOCAL_ADMIN_PERMISSIONS);

        return userInfo;
    }

    function logout() {
        authService.logout();
        localStorage.removeItem("pos_permissions");
        setUser(null);
        setPermissions([]);
    }

    function hasPermission(permission) {
        if (!permission) return true;
        return permissions.includes(permission);
    }

    const value = {
        user,
        permissions,
        loading,
        login,
        logout,
        hasPermission,
        isAuthenticated: !!user,
    };

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
    const ctx = useContext(AuthContext);
    if (!ctx) {
        throw new Error("useAuth must be used inside <AuthProvider>");
    }
    return ctx;
}