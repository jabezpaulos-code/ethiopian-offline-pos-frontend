import axios from "axios";

// Backend base URL. Change this later when you deploy.
const API_BASE_URL = "https://192.168.27.240:7136/api";

const api = axios.create({
    baseURL: API_BASE_URL,
    headers: {
        "Content-Type": "application/json",
    },
});

// Attach the JWT to every request automatically
api.interceptors.request.use((config) => {
    const token = localStorage.getItem("pos_token");
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

// If the server says 401, clear the token and send the user back to login
api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response && error.response.status === 401) {
            localStorage.removeItem("pos_token");
            localStorage.removeItem("pos_user");
            if (window.location.pathname !== "/login") {
                window.location.href = "/login";
            }
        }
        return Promise.reject(error);
    }
);

export default api;