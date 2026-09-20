import api from "./api";

export const backupService = {
    async info() {
        const response = await api.get("/backup/info");
        return response.data;
    },

    // Returns a Blob (the .db file)
    async download() {
        const response = await api.get("/backup/download", {
            responseType: "blob",
        });
        return response;
    },

    async restore(file) {
        const formData = new FormData();
        formData.append("file", file);

        const response = await api.post("/backup/restore", formData, {
            headers: { "Content-Type": "multipart/form-data" },
        });
        return response.data;
    },
};