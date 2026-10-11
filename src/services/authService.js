import api from "./api";

export const authService = {
    async login(username, password) {
        const response = await api.post("/auth/login", { username, password });
        return response.data; // { token, ... }
    },
    async changeOwnPassword(currentPassword, newPassword) {
        const response = await api.post("/auth/change-password", {
            currentPassword,
            newPassword,
        });
        return response.data;
   
    },

    logout() {
        localStorage.removeItem("pos_token");
        localStorage.removeItem("pos_user");
    },

    getToken() {
        return localStorage.getItem("pos_token");
    },

    getUser() {
        const raw = localStorage.getItem("pos_user");
        return raw ? JSON.parse(raw) : null;
    },

    isAuthenticated() {
        return !!localStorage.getItem("pos_token");
    },

    setSession(token, user) {
        localStorage.setItem("pos_token", token);
        if (user) {
            localStorage.setItem("pos_user", JSON.stringify(user));
        }
    },
};