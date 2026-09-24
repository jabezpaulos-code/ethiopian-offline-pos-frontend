import api from "./api";

export const purchasesService = {
    async getAll() {
        const response = await api.get("/purchases");
        return response.data;
    },

    async getById(id) {
        const response = await api.get(`/purchases/${id}`);
        return response.data;
    },

    async create(payload) {
        const response = await api.post("/purchases", payload);
        return response.data;
    },

    async update(id, payload) {
        const response = await api.put(`/purchases/${id}`, payload);
        return response.data;
    },

    async markOrdered(id) {
        const response = await api.post(`/purchases/${id}/order`);
        return response.data;
    },

    async receive(id) {
        const response = await api.post(`/purchases/${id}/receive`);
        return response.data;
    },

    async cancel(id) {
        const response = await api.post(`/purchases/${id}/cancel`);
        return response.data;
    },

    async remove(id) {
        const response = await api.delete(`/purchases/${id}`);
        return response.data;
    },
};