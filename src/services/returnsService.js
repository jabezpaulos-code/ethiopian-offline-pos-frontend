import api from "./api";

export const returnsService = {
    async getAll() {
        const response = await api.get("/returns");
        return response.data;
    },

    async getById(id) {
        const response = await api.get(`/returns/${id}`);
        return response.data;
    },

    async getReturnable(saleId) {
        const response = await api.get(`/returns/returnable/${saleId}`);
        return response.data;
    },

    async create(payload) {
        const response = await api.post("/returns", payload);
        return response.data;
    },
};