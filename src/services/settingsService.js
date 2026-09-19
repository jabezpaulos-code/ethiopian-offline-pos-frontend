import api from "./api";

export const settingsService = {
    async get() {
        const response = await api.get("/settings");
        return response.data;
    },

    async update(payload) {
        const response = await api.put("/settings", payload);
        return response.data;
    },
};