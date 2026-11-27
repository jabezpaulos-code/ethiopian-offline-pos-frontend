import api from "./api";

export const productsService = {
    async getAll(includeDeleted = false) {
        const response = await api.get(
            includeDeleted ? "/products?includeDeleted=true" : "/products"
        );
        return response.data;
    },
    async getById(id) {
        const response = await api.get(`/products/${id}`);
        return response.data;
    },
    async create(payload) {
        const response = await api.post("/products", payload);
        return response.data;
    },
    async update(id, payload) {
        const response = await api.put(`/products/${id}`, payload);
        return response.data;
    },
    async remove(id) {
        const response = await api.delete(`/products/${id}`);
        return response.data;
    },
    async restore(id) {
        const response = await api.post(`/products/${id}/restore`);
        return response.data;
    },
};