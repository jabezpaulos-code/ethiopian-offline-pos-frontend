import api from "./api";

export const inventoryService = {
    async getAll() {
        const response = await api.get("/inventory");
        return response.data;
    },

    async getDetail(productId) {
        const response = await api.get(`/inventory/${productId}`);
        return response.data;
    },

    async lowStock() {
        const response = await api.get("/inventory/low-stock");
        return response.data;
    },

    async expiring() {
        const response = await api.get("/inventory/expiring");
        return response.data;
    },

    async setReorder(productId, payload) {
        const response = await api.put(`/inventory/${productId}/reorder`, payload);
        return response.data;
    },

    async adjust(productId, payload) {
        const response = await api.post(`/inventory/${productId}/adjust`, payload);
        return response.data;
    },
};