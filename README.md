This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Cadastro de produto com IA

Na página existente `/produtos/criar`, escolha uma imagem JPEG, PNG ou WebP de até
10 MB ou clique em **Abrir câmera** e **Tirar foto**. Depois, clique em
**Analisar imagem**. A câmera mostra uma prévia na própria página, prioriza a
câmera traseira e é desligada ao capturar, fechar ou sair da página. Ela solicita
permissão no navegador e requer HTTPS ou localhost, conforme a
[documentação de getUserMedia](https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia).
As fotos capturadas são enviadas como JPEG, com o mesmo limite de tamanho.

O frontend utiliza a mesma instância Axios
e autenticação do cadastro para enviar o arquivo a `/api/media/images/` e a chave
retornada a `/api/v1/produtos/analisar-imagem/`.

Nome, marca cadastrada, tipo, capacidade em ml e preço são preenchidos quando
identificados. Campos desconhecidos preservam os valores já digitados; a
quantidade em estoque é informada pelo usuário. Revise e altere as sugestões:
somente **Cadastrar produto** envia o cadastro. A imagem usada na análise não é
anexada ao produto. O cadastro manual continua disponível, inclusive se a análise
falhar, e uma nova tentativa de análise reutiliza o upload já realizado.

O backend deve estar em execução no endereço configurado em `services/api.ts`,
com as migrations aplicadas e `GEMINI_API_KEY` e `GEMINI_MODEL` definidos apenas
no backend. Upload e análise exigem um usuário com `is_staff`, seguindo a permissão
existente de cadastro. Veja a [configuração do backend](../backend/README.md).

## Deploy na Vercel

Este repositório já tem a estrutura padrão reconhecida pela Vercel para Next.js.
Importe o repositório do frontend, mantenha **Framework Preset: Next.js** e a raiz
do projeto como `/` (raiz deste repositório). Os comandos padrão `npm install` e
`npm run build` são suficientes.

Configure a variável de ambiente `NEXT_PUBLIC_API_URL` nos ambientes da Vercel
(Production e, se necessário, Preview) com a URL pública do backend, incluindo o
prefixo `/api/v1` e sem barra no final. Exemplo: `https://gerenciador-api.onrender.com/api/v1`.
O arquivo `.env.example` contém esse formato. Faça um novo deploy depois de mudar
a variável, pois `NEXT_PUBLIC_*` é incorporada ao bundle durante o build.

No Render, defina `FRONTEND_URL` como o domínio de produção exato da Vercel, por
exemplo `https://meu-gerenciador.vercel.app`. A API aceita apenas as origens
configuradas; para previews, acrescente os domínios desejados à variável
`CORS_ALLOWED_ORIGINS` no Render, separados por vírgula.

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
