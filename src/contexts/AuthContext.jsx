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
        const data = await authService.login(username, password);
        const token = data.token || data.Token;
        if (!token) {
            throw new Error("No token returned from server.");
        }

        const payload = decodeJwt(token);
        const userInfo = {
            username: payload?.unique_name || payload?.name || username,
            role: payload?.["http://schemas.microsoft.com/ws/2008/06/identity/claims/role"],
            fullName: payload?.fullName,
        };

        const userPermissions = data.permissions || data.Permissions || [];

        authService.setSession(token, userInfo);
        localStorage.setItem("pos_permissions", JSON.stringify(userPermissions));

        setUser(userInfo);
        setPermissions(userPermissions);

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