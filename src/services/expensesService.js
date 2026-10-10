import api from "./api";

export const expensesService = {
    async getAll() {
        const response = await api.get("/expenses");
        return response.data;
    },
    async getById(id) {
        const response = await api.get(`/expenses/${id}`);
        return response.data;
    },
    async create(payload) {
        const response = await api.post("/expenses", payload);
        return response.data;
    },
    async update(id, payload) {
        const response = await api.put(`/expenses/${id}`, payload);
        return response.data;
    },
    async remove(id) {
        const response = await api.delete(`/expenses/${id}`);
        return response.data;
    },
};

export const EXPENSE_CATEGORIES = [
    "Rent",
    "Utilities",
    "Salaries",
    "Transport",
    "Marketing",
    "Maintenance",
    "Supplies",
    "Other",
];