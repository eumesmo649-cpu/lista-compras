# Lista de Compras

App simples para anotar os produtos da compra mensal e gerar a planilha Excel.
Funciona no celular, sem internet (depois do primeiro acesso), sem login. Os dados ficam salvos no próprio aparelho.

## Rodar no computador

Precisa do [Node.js](https://nodejs.org) 20 ou mais novo.

```bash
npm install
npm run dev
```

Abra o endereço que aparecer (normalmente http://localhost:5173).

## Gerar a versão de produção

```bash
npm run build
```

Os arquivos prontos ficam na pasta `dist/`. Para testar essa versão (inclusive o modo offline):

```bash
npm run preview
```

## Publicar de graça

**Vercel (mais fácil)**
1. Coloque a pasta do projeto num repositório do GitHub.
2. Em vercel.com, entre com a conta do GitHub, clique em *Add New > Project* e escolha o repositório.
3. Clique em *Deploy*. A Vercel já detecta o Vite sozinha. No fim, ela mostra o endereço do app.

**GitHub Pages**
1. Envie o projeto para um repositório do GitHub (branch `main`).
2. No repositório: *Settings > Pages > Source* → escolha **GitHub Actions**.
3. O arquivo `.github/workflows/deploy.yml` publica automaticamente. O endereço será `https://SEU-USUARIO.github.io/NOME-DO-REPOSITORIO/`.

## Instalar no celular (Android)

1. Abra o endereço do app no **Chrome** do celular (precisa de internet só nessa primeira vez).
2. Toque em **Instalar aplicativo** (botão no topo do app) ou no menu ⋮ do Chrome → **Instalar app** / **Adicionar à tela inicial**.
3. O ícone verde “Compras” aparece na tela inicial. Depois disso funciona sem internet.

> Importante: os dados ficam guardados no aparelho em que o app foi usado. Limpar os dados do navegador/app apaga a lista. Para ter cópia, use **Gerar arquivo Excel**.

## Como funciona

- Os produtos novos aparecem no topo da lista; no Excel saem na ordem em que foram digitados.
- **Gerar lista para imprimir** cria um PDF (folha A4, 2 colunas, com um quadradinho ao lado de cada produto para riscar na hora da compra). Depois é só abrir o arquivo baixado e imprimir.
- **Nova compra do mês** guarda a lista atual em **Compras anteriores** (onde dá para ver e gerar o Excel de novo) e começa uma lista vazia.
- A quantidade é sempre texto, exatamente como digitada (ex.: `20 unidades`).

## Arquivos principais

| Arquivo | Para que serve |
| --- | --- |
| `src/App.tsx` | Tela principal: formulário, lista, editar/excluir, nova compra |
| `src/History.tsx` | Tela “Compras anteriores” |
| `src/db.ts` | Salvamento no aparelho (IndexedDB) |
| `src/excel.ts` | Geração do arquivo .xlsx (SheetJS) |
| `src/pdf.ts` | Geração da lista em PDF de 2 colunas para imprimir (jsPDF) |
| `src/Modal.tsx`, `src/ui.ts` | Janelas de confirmação e estilos dos botões |
| `src/main.tsx`, `src/index.css` | Início do app e estilos globais (Tailwind, fonte Inter) |
| `vite.config.ts` | Configuração do Vite e do PWA (manifest e service worker) |
| `public/` | Ícones do app (gerados por `npm run icons`) |
| `scripts/make-icons.mjs` | Gera os ícones PNG |
| `.github/workflows/deploy.yml` | Publicação automática no GitHub Pages |
