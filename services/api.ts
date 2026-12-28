import axios from "axios";

const apiUrl = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "")
    || (process.env.NODE_ENV === "development" ? "http://localhost:8000/api/v1" : undefined);

if (!apiUrl) {
    throw new Error("NEXT_PUBLIC_API_URL não está configurada.");
}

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