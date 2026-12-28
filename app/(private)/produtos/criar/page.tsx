"use client"

import { useEffect, useRef, useState } from "react"
import { useRouter } from "next/navigation";
import { isAxiosError } from "axios";
import { fetchMarcas, Marca } from "@/services/marcas";
import { analisarImagemProduto, createProdutos, uploadImagemProduto } from "@/services/produtos";
import RequireAuth from "@/components/auth/RequireAuth";

function mensagemErro(erro: unknown, mensagemPadrao: string) {
    if (isAxiosError<Record<string, string | string[]>>(erro) && erro.response?.data && typeof erro.response.data === "object") {
        const mensagens = Object.values(erro.response.data).flat();
        const mensagem = mensagens.find(valor => typeof valor === "string");
        if (mensagem) return mensagem;
    }
    return mensagemPadrao;
}

export default function NovoProduto() {
    const router = useRouter();

    const [nome, setNome] = useState("");
    const [marca, setMarca] = useState<number>(0);
    const [marcas, setMarcas] = useState<Marca[]>([]);
    const [preco, setPreco] = useState<number | "">("");
    const [quantidade, setQuantidade] = useState<number | "">("");
    const [tipo, setTipo] = useState("");
    const [capacidade, setCapacidade] = useState<number | "">("");
    const [imagem, setImagem] = useState<File | null>(null);
    const [chaveImagem, setChaveImagem] = useState<string | null>(null);
    const [analisando, setAnalisando] = useState(false);
    const [salvando, setSalvando] = useState(false);
    const [carregandoMarcas, setCarregandoMarcas] = useState(true);
    const [erroImagem, setErroImagem] = useState("");
    const [erroCadastro, setErroCadastro] = useState("");
    const [avisoAnalise, setAvisoAnalise] = useState("");
    const [cameraAberta, setCameraAberta] = useState(false);
    const [abrindoCamera, setAbrindoCamera] = useState(false);
    const [cameraPronta, setCameraPronta] = useState(false);
    const videoRef = useRef<HTMLVideoElement>(null);
    const arquivoRef = useRef<HTMLInputElement>(null);
    const cameraRef = useRef<MediaStream | null>(null);
    const sessaoCamera = useRef(0);

    useEffect(() => () => {
        sessaoCamera.current += 1;
        cameraRef.current?.getTracks().forEach(track => track.stop());
    }, []);

    useEffect(() => {
        fetchMarcas()
            .then(marcas => {
                setMarcas(marcas);
                if (marcas.length === 0) setErroCadastro("Cadastre uma marca antes de cadastrar o produto.");
            })
            .catch(() => setErroCadastro("Não foi possível carregar as marcas. Recarregue a página para tentar novamente."))
            .finally(() => setCarregandoMarcas(false));
    }, []);

    function selecionarImagem(arquivo: File) {
        setImagem(null);
        setChaveImagem(null);
        setErroImagem("");
        setAvisoAnalise("");

        if (!["image/jpeg", "image/png", "image/webp"].includes(arquivo.type)) {
            setErroImagem("Selecione uma imagem JPEG, PNG ou WebP.");
            return false;
        }
        if (arquivo.size > 10 * 1024 * 1024) {
            setErroImagem("A imagem deve ter no máximo 10 MB.");
            return false;
        }
        setImagem(arquivo);
        return true;
    }

    function handleImagem(e: React.ChangeEvent<HTMLInputElement>) {
        const arquivo = e.target.files?.[0];
        if (arquivo && !selecionarImagem(arquivo)) e.target.value = "";
    }

    function fecharCamera() {
        sessaoCamera.current += 1;
        cameraRef.current?.getTracks().forEach(track => track.stop());
        cameraRef.current = null;
        if (videoRef.current) videoRef.current.srcObject = null;
        setCameraAberta(false);
        setAbrindoCamera(false);
        setCameraPronta(false);
    }

    async function abrirCamera() {
        if (analisando || salvando || cameraAberta || abrindoCamera) return;
        setErroImagem("");
        if (!navigator.mediaDevices?.getUserMedia) {
            setErroImagem("A câmera não está disponível neste navegador. Acesse por HTTPS ou localhost, ou escolha uma imagem do dispositivo.");
            return;
        }

        const sessao = ++sessaoCamera.current;
        setAbrindoCamera(true);
        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                video: { facingMode: { ideal: "environment" }, width: { ideal: 1920 }, height: { ideal: 1080 } },
                audio: false,
            });
            // Uma permissão pode chegar depois de fechar a câmera ou sair da página.
            if (sessao !== sessaoCamera.current) {
                stream.getTracks().forEach(track => track.stop());
                return;
            }
            cameraRef.current = stream;
            if (!videoRef.current) {
                fecharCamera();
                return;
            }
            videoRef.current.srcObject = stream;
            setCameraAberta(true);
            await videoRef.current.play();
        } catch (erro: unknown) {
            if (sessao !== sessaoCamera.current) return;
            fecharCamera();
            const nomeErro = erro instanceof DOMException ? erro.name : "";
            setErroImagem(nomeErro === "NotAllowedError"
                ? "Permita o acesso à câmera no navegador para tirar a foto, ou escolha uma imagem do dispositivo."
                : "Não foi possível abrir a câmera. Verifique se ela está disponível ou escolha uma imagem do dispositivo.");
        } finally {
            if (sessao === sessaoCamera.current) setAbrindoCamera(false);
        }
    }

    function tirarFoto() {
        const video = videoRef.current;
        if (!video || !cameraPronta || !video.videoWidth || !video.videoHeight) return;
        const canvas = document.createElement("canvas");
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        const contexto = canvas.getContext("2d");
        if (!contexto) {
            setErroImagem("Não foi possível capturar a foto. Tente novamente ou escolha uma imagem do dispositivo.");
            return;
        }
        contexto.drawImage(video, 0, 0);
        const sessao = sessaoCamera.current;
        setCameraPronta(false);
        canvas.toBlob(blob => {
            if (sessao !== sessaoCamera.current) return;
            if (!blob) {
                setErroImagem("Não foi possível capturar a foto. Tente novamente.");
                setCameraPronta(true);
                return;
            }
            selecionarImagem(new File([blob], "foto-camera.jpg", { type: "image/jpeg" }));
            if (arquivoRef.current) arquivoRef.current.value = "";
            fecharCamera();
        }, "image/jpeg", 0.92);
    }

    async function handleAnalise() {
        if (!imagem || analisando || salvando || carregandoMarcas || cameraAberta || abrindoCamera) return;
        setAnalisando(true);
        setErroImagem("");
        setAvisoAnalise("");

        try {
            const chave = chaveImagem ?? await uploadImagemProduto(imagem);
            setChaveImagem(chave);
            const sugestao = await analisarImagemProduto(chave);

            // Só substitua campos identificados; valores manuais continuam disponíveis.
            if (sugestao.nome !== null) setNome(sugestao.nome);
            if (sugestao.tipo !== null) setTipo(sugestao.tipo);
            if (sugestao.capacidade !== null) setCapacidade(sugestao.capacidade);
            if (sugestao.preco !== null) setPreco(Number(sugestao.preco));
            if (sugestao.marca !== null && marcas.some(item => item.id === sugestao.marca)) {
                setMarca(sugestao.marca);
            }

            const camposIdentificados = [sugestao.nome, sugestao.tipo, sugestao.capacidade, sugestao.preco, sugestao.marca];
            let aviso = camposIdentificados.some(valor => valor !== null)
                ? "Análise concluída. Revise os campos preenchidos e informe os dados que faltam, incluindo a quantidade em estoque. O produto só será salvo ao clicar em Cadastrar produto."
                : "Não foi possível identificar os campos do produto. Tente outra foto ou preencha o formulário manualmente.";
            if (sugestao.nome_marca && !marcas.some(item => item.id === sugestao.marca)) {
                aviso += ` Marca identificada: ${sugestao.nome_marca}. Selecione uma marca cadastrada no formulário.`;
            }
            setAvisoAnalise(aviso);
        } catch (erro: unknown) {
            setErroImagem(mensagemErro(erro, "Não foi possível analisar a imagem. Tente novamente ou preencha o formulário manualmente."));
        } finally {
            setAnalisando(false);
        }
    }

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        if (analisando || salvando || carregandoMarcas || !marca || cameraAberta || abrindoCamera) return;

        if (preco === "" || quantidade === "") {
            alert("Preencha todos os campos numéricos")
            return;
        }

        setSalvando(true);
        setErroCadastro("");
        try {
            await createProdutos({
                nome,
                marca,
                preco,
                quantidade,
                tipo: tipo || null,
                capacidade: capacidade === "" ? null : capacidade,
            });

            alert("Produto cadastrado com sucesso");
            router.replace("/produtos");
        } catch (erro: unknown) {
            setErroCadastro(mensagemErro(erro, "Não foi possível cadastrar o produto. Revise os campos e tente novamente."));
            setSalvando(false);
        }
    }

    return (
        <RequireAuth>
            <div className="max-w-md">
                <h2 className="text-2xl font-bold mb-4">Cadastrar novo produto</h2>
                <div className="border rounded p-4 mb-4 space-y-3" aria-busy={analisando}>
                    <label htmlFor="imagem-produto" className="block font-medium">Preencher com IA a partir de uma imagem (opcional)</label>
                    <p id="imagem-ajuda" className="text-sm text-gray-600">
                        Tire uma foto ou escolha uma imagem JPEG, PNG ou WebP de até 10 MB para sugerir os dados do produto. Revise os campos antes de cadastrar.
                    </p>
                    <input
                    id="imagem-produto"
                    ref={arquivoRef}
                    className="sr-only"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    aria-describedby="imagem-ajuda"
                    onChange={handleImagem}
                    disabled={analisando || salvando || cameraAberta || abrindoCamera}
                    />
                    <div className="flex flex-wrap gap-2">
                        <button
                        className="border px-4 py-2 rounded disabled:opacity-50"
                        type="button"
                        onClick={() => arquivoRef.current?.click()}
                        disabled={analisando || salvando || cameraAberta || abrindoCamera}
                        >Escolher imagem</button>
                        <button
                        className="border px-4 py-2 rounded disabled:opacity-50"
                        type="button"
                        onClick={abrirCamera}
                        disabled={analisando || salvando || cameraAberta || abrindoCamera}
                        >{abrindoCamera ? "Abrindo câmera…" : "Abrir câmera"}</button>
                    </div>
                    <div hidden={!cameraAberta} className="space-y-2">
                        <video
                        ref={videoRef}
                        className="w-full rounded bg-white border"
                        aria-label="Prévia da câmera"
                        autoPlay
                        muted
                        playsInline
                        onCanPlay={() => setCameraPronta(true)}
                        />
                        <button
                        className="bg-white text-black border border-black px-4 py-2 rounded disabled:opacity-50"
                        type="button"
                        onClick={tirarFoto}
                        disabled={!cameraPronta}
                        >Tirar foto</button>
                    </div>
                    {(cameraAberta || abrindoCamera) && <button className="border px-4 py-2 rounded" type="button" onClick={fecharCamera}>Fechar câmera</button>}
                    {imagem && <p className="text-sm text-gray-700">Imagem selecionada: {imagem.name}</p>}
                    <button
                    className="bg-white text-black border border-black px-4 py-2 rounded disabled:opacity-50"
                    type="button"
                    onClick={handleAnalise}
                    disabled={!imagem || analisando || salvando || carregandoMarcas || cameraAberta || abrindoCamera}
                    >
                        {analisando ? "Analisando imagem…" : "Analisar imagem"}
                    </button>
                    {erroImagem && <p role="alert" className="text-sm font-semibold text-black">{erroImagem}</p>}
                    {avisoAnalise && <p role="status" className="text-sm text-gray-700">{avisoAnalise}</p>}
                </div>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <fieldset disabled={analisando || salvando} className="space-y-4">
                    <input 
                    className="w-full border p-2"
                    type="text" 
                    placeholder="Nome do produto"
                    aria-label="Nome do produto"
                    minLength={2}
                    maxLength={100}
                    value={nome}
                    onChange={e => setNome(e.target.value)}
                    required
                    />
                    <select
                    className="w-full border p-2"
                    value={marca || ""}
                    aria-label="Marca"
                    onChange={e => setMarca(Number(e.target.value))}
                    disabled={carregandoMarcas}
                    required
                    >
                        <option value="">Selecione a marca</option>
                        {marcas.map((marca) => (
                            <option key={marca.id} value={marca.id}>
                                {marca.nome}
                            </option>
                        ))}
                    </select>
                    <input
                    className="w-full border p-2"
                    type="text"
                    placeholder="Tipo (opcional)"
                    aria-label="Tipo"
                    maxLength={35}
                    value={tipo}
                    onChange={e => setTipo(e.target.value)}
                    />
                    <input
                    className="w-full border p-2"
                    type="number"
                    placeholder="Capacidade em ml (opcional)"
                    aria-label="Capacidade em ml"
                    min={0}
                    max={2147483647}
                    step={1}
                    value={capacidade}
                    onChange={e => setCapacidade(e.target.value === "" ? "" : Number(e.target.value))}
                    />
                    <input 
                    className="w-full border p-2"
                    type="number"
                    placeholder="Preço"
                    aria-label="Preço"
                    min={0.01}
                    max={99999999.99}
                    step="0.01"
                    value={preco}
                    onChange={e => setPreco(e.target.value === "" ? "" : Number(e.target.value))}
                    required
                    />
                    <input 
                    className="w-full border p-2"
                    type="number"
                    placeholder="Quantidade"
                    aria-label="Quantidade"
                    min={0}
                    max={2147483647}
                    step={1}
                    value={quantidade}
                    onChange={e => setQuantidade(e.target.value === "" ? "" : Number(e.target.value))}
                    required
                    />
                    <button className="bg-white text-black border border-black hover:bg-black hover:text-white px-4 py-2 rounded disabled:opacity-50" type="submit" disabled={carregandoMarcas || marcas.length === 0 || cameraAberta || abrindoCamera}>
                        {salvando ? "Cadastrando…" : "Cadastrar produto"}
                    </button>
                    <button
                    className="border hover:bg-black hover:text-white px-4 py-2 ml-2 rounded disabled:opacity-50"
                    type="button"
                    onClick={() => {
                        setNome("");
                        setMarca(0);
                        setPreco("");
                        setQuantidade("");
                        setTipo("");
                        setCapacidade("");
                        setErroCadastro("");
                    }}
                    disabled={salvando}
                    >
                        Limpar
                    </button>
                    </fieldset>
                    {erroCadastro && <p role="alert" className="text-sm font-semibold text-black">{erroCadastro}</p>}
                </form>
            </div>
        </RequireAuth>
    )
}
