import axios from "axios";

const configuredUrl = (
    "https://gerenciamento-qwez.onrender.com/"
).replace(/\/+$/, "");

const apiUrl = /\/api\/v\d+$/.test(configuredUrl)
    ? configuredUrl
    : `${configuredUrl}/api/v1`;

const api = axios.create({
    baseURL: apiUrl,
    headers: {
        "Content-Type": "application/json"
    }
});

api.interceptors.request.use((config) => {
    if (typeof window !== "undefined") {
        const token = localStorage.getItem("token");
        if (token) {
            config.headers.Authorization = `Bearer ${token}`
        }
    }
    return config
})

export default api;