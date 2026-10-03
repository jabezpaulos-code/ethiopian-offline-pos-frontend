import api from "./api";

export const salesService = {
    async getAll() {
        const response = await api.get("/sales");
        return response.data;
    },

    async getById(id) {
        const response = await api.get(`/sales/${id}`);
        return response.data;
    },

    async create(payload) {
        const response = await api.post("/sales", payload);
        return response.data;
    },

    async cancel(id) {
        const response = await api.post(`/sales/${id}/cancel`);
        return response.data;
    },
};