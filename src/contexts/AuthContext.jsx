import { createContext, useContext, useEffect, useState } from "react";
import { authService } from "../services/authService";

const AuthContext = createContext(null);

// Decode a JWT payload without a library (base64url decode)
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
            }
        }
        setLoading(false);
    }, []);

    async function login(username, password) {
        const data = await authService.login(username, password);
        // Backend returns { token: "..." }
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
        authService.setSession(token, userInfo);
        setUser(userInfo);
        return userInfo;
    }

    function logout() {
        authService.logout();
        setUser(null);
    }

    const value = {
        user,
        loading,
        login,
        logout,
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