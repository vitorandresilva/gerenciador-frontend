"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { login } from "@/services/auth";
import { useAuth } from "@/contexts/AuthContext";

export default function Login() {
    const auth = useAuth();
    const router = useRouter();

    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");

    async function handleSubmit(e:React.FormEvent) {
        e.preventDefault();

        try {
            const data = await login(username, password);
            document.cookie = `token=${data.access}; path=/; SameSite=Lax${window.location.protocol === "https:" ? "; Secure" : ""}` // Para o middleware
            auth.login(data.access, data.user);
            alert("Bem-vindo!");
            router.refresh();
            router.replace("/");
        } catch (error: unknown) {
            console.error("Erro ao realizar login: ", error);
        }
    }

    return(
        <div className="max-w-sm mx-auto mt-20">
            <h1 className="text-2xl font-bold mb-4">Login</h1>
            <form onSubmit={handleSubmit} className="flex flex-col gap-3">
                <input 
                type="text" 
                placeholder="Username"
                value={username}
                onChange={e => setUsername(e.target.value)}
                className="border p-2"
                />
                <input 
                type="password" 
                placeholder="Senha"
                value={password}
                onChange={e => setPassword(e.target.value)}
                className="border p-2"
                />
                <button 
                type="submit"
                className="bg-white text-black border border-black hover:bg-black hover:text-white p-2 rounded"
                >
                    Entrar
                </button>
            </form>
        </div>
    )
}