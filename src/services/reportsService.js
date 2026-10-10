import api from "./api";

function q(params) {
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries(params || {})) {
        if (v !== undefined && v !== null && v !== "") qs.append(k, v);
    }
    const s = qs.toString();
    return s ? `?${s}` : "";
}

export const reportsService = {
    async salesSummary(from, to) {
        const response = await api.get(`/reports/sales-summary${q({ from, to })}`);
        return response.data;
    },
    async topProducts(from, to, limit = 10) {
        const response = await api.get(`/reports/top-products${q({ from, to, limit })}`);
        return response.data;
    },
    async paymentMethods(from, to) {
        const response = await api.get(`/reports/payment-methods${q({ from, to })}`);
        return response.data;
    },
    async profit(from, to) {
        const response = await api.get(`/reports/profit${q({ from, to })}`);
        return response.data;
    },
    async lowStock() {
        const response = await api.get("/reports/low-stock");
        return response.data;
    },
    async expiring(days = 7) {
        const response = await api.get(`/reports/expiring${q({ days })}`);
        return response.data;
    },
    async stockValuation() {
        const response = await api.get("/reports/stock-valuation");
        return response.data;
    },
    async inventoryMovement(from, to) {
        const response = await api.get(`/reports/inventory-movement${q({ from, to })}`);
        return response.data;
    },
    async stockTurnover(from, to, limit = 10) {
        const response = await api.get(`/reports/stock-turnover${q({ from, to, limit })}`);
        return response.data;
    },
    async shrinkage(from, to) {
        const response = await api.get(`/reports/shrinkage${q({ from, to })}`);
        return response.data;
    },
    async topCustomers(from, to, limit = 10) {
        const response = await api.get(`/reports/top-customers${q({ from, to, limit })}`);
        return response.data;
    },
    async customerSummary(from, to) {
        const response = await api.get(`/reports/customer-summary${q({ from, to })}`);
        return response.data;
    },
    async inactiveCustomers(days = 30) {
        const response = await api.get(`/reports/inactive-customers${q({ days })}`);
        return response.data;
    },
    async topSuppliers(from, to, limit = 10) {
        const response = await api.get(`/reports/top-suppliers${q({ from, to, limit })}`);
        return response.data;
    },
    async supplierSummary(from, to) {
        const response = await api.get(`/reports/supplier-summary${q({ from, to })}`);
        return response.data;
    },
    async inactiveSuppliers(days = 30) {
        const response = await api.get(`/reports/inactive-suppliers${q({ days })}`);
        return response.data;
    },

};