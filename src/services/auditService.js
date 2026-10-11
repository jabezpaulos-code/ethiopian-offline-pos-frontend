import api from "./api";

export const auditService = {
    async getAll(params = {}) {
        const qs = new URLSearchParams();
        for (const [k, v] of Object.entries(params)) {
            if (v !== undefined && v !== null && v !== "") qs.append(k, v);
        }
        const q = qs.toString();
        const response = await api.get(`/audit-logs${q ? `?${q}` : ""}`);
        return response.data;
    },
    async filters() {
        const response = await api.get("/audit-logs/filters");
        return response.data;
    },
};