import api from "./api";

export const unitsService = {
    async getAll() {
        const response = await api.get("/units");
        return response.data;
    },

    async getById(id) {
        const response = await api.get(`/units/${id}`);
        return response.data;
    },

    async create(payload) {
        const response = await api.post("/units", payload);
        return response.data;
    },

    async update(id, payload) {
        const response = await api.put(`/units/${id}`, payload);
        return response.data;
    },

    async remove(id) {
        const response = await api.delete(`/units/${id}`);
        return response.data;
    },
};