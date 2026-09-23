import api from "./api";

export const suppliersService = {
    async getAll() {
        const response = await api.get("/suppliers");
        return response.data;
    },

    async getById(id) {
        const response = await api.get(`/suppliers/${id}`);
        return response.data;
    },

    async create(payload) {
        const response = await api.post("/suppliers", payload);
        return response.data;
    },

    async update(id, payload) {
        const response = await api.put(`/suppliers/${id}`, payload);
        return response.data;
    },

    async remove(id) {
        const response = await api.delete(`/suppliers/${id}`);
        return response.data;
    },
};