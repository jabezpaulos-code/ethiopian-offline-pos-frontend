import api from "./api";

export const brandsService = {
    async getAll() {
        const response = await api.get("/brands");
        return response.data;
    },

    async getById(id) {
        const response = await api.get(`/brands/${id}`);
        return response.data;
    },

    async create(payload) {
        const response = await api.post("/brands", payload);
        return response.data;
    },

    async update(id, payload) {
        const response = await api.put(`/brands/${id}`, payload);
        return response.data;
    },

    async remove(id) {
        const response = await api.delete(`/brands/${id}`);
        return response.data;
    },
};