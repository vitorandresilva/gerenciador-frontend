import axios from "axios";

const api = axios.create({
    //baseURL: "https://gerenciamento-qwez.onrender.com/api/v1",
    baseURL: "http://localhost:8000/api/v1",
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

export default api