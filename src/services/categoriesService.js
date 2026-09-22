import api from "./api";

export const categoriesService = {
    async getAll() {
        const response = await api.get("/categories");
        return response.data;
    },

    async getById(id) {
        const response = await api.get(`/categories/${id}`);
        return response.data;
    },

    async create(payload) {
        const response = await api.post("/categories", payload);
        return response.data;
    },

    async update(id, payload) {
        const response = await api.put(`/categories/${id}`, payload);
        return response.data;
    },

    async remove(id) {
        const response = await api.delete(`/categories/${id}`);
        return response.data;
    },
};