import api from "./api";

type ProdutoPayload = {
    nome: string,
    marca: number,
    preco: number,
    quantidade: number,
    tipo?: string | null,
    capacidade?: number | null,
}

export type SugestaoProduto = {
    nome: string | null,
    marca: number | null,
    nome_marca: string | null,
    tipo: string | null,
    capacidade: number | null,
    preco: string | null,
}

export async function uploadImagemProduto(imagem: File): Promise<string> {
    const dados = new FormData();
    dados.append("file", imagem);

    // O uploader fica em /api/media/, fora do prefixo /api/v1 dos produtos.
    const response = await api.post<{ attachment_key: string }>("../media/images/", dados, {
        headers: { "Content-Type": undefined },
    });
    return response.data.attachment_key;
}

export async function analisarImagemProduto(imagem: string): Promise<SugestaoProduto> {
    const response = await api.post<SugestaoProduto>("/produtos/analisar-imagem/", { imagem });
    return response.data;
}

export async function fetchProdutos() {
    const response = await api.get('/produtos/');
    console.log("Fetch: ", response);
    return response.data;
}

export async function getProdutoById(id: string) {
    const response = await api.get(`/produtos/${id}`);
    return response.data;
}

export async function createProdutos(produto: ProdutoPayload) {
    const response = await api.post('/produtos/', produto);
    return response.data;
}

export async function editProduto(produto: ProdutoPayload, id: string) {
    const response = await api.patch(`/produtos/${id}/`, produto);
    return response.data;
}

export async function deleteProduto(id: number) {
    await api.delete(`/produtos/${id}/`);
}
