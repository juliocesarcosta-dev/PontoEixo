# PontoEixo · Frontend

Interface web do PontoEixo, feita em Next.js 16 (App Router) com React 19, TypeScript e Tailwind CSS 4.

## Como rodar

Com o backend em <http://localhost:8080> (veja [docs/backend.md](../docs/backend.md)):

```bash
npm install
npm run dev
```

Abra <http://localhost:3000>. Outros comandos:

| Comando | O que faz |
|---|---|
| `npm run build` | Build de produção (também confere os tipos) |
| `npm run lint` | ESLint |
| `npx tsc --noEmit` | Só a checagem de tipos |

A única variável é `BACKEND_URL` (padrão `http://localhost:8080`), em `.env.local`. Veja `.env.example`.

## Como o frontend fala com o backend

O navegador nunca chama o Spring direto. Tudo vai para `/api/*` no próprio Next, que repassa ao backend (`rewrites` em `next.config.ts`). Assim frontend e API ficam no mesmo endereço, e:

- o cookie de sessão (`PONTOEIXO_SESSAO`, HttpOnly) funciona sem CORS;
- o cookie `XSRF-TOKEN` pode ser lido pelo JavaScript para mandar o cabeçalho `X-XSRF-TOKEN`.

### Pasta `src/api`

É a **única** parte do código que faz requisições ao backend. Nenhum componente chama `fetch` direto.

| Arquivo | Conteúdo |
|---|---|
| `cliente.ts` | `requisicao()`: monta a URL, manda JSON ou `FormData`, cuida do CSRF e converte erros em `ErroApi` |
| `tipos.ts` | Tipos que espelham os DTOs do backend |
| `auth.ts` | Login, cadastro, logout, usuário atual |
| `imoveis.ts` | CRUD de imóveis, resumo e troca de status |
| `inquilinos.ts` | CRUD de inquilinos e registro de saída |
| `documentos.ts` | Lista de documentos, envio de contrato, relatório CSV, backup |
| `drive.ts` | Status, conexão e desconexão do Google Drive |
| `enderecos.ts` | Serviços públicos de endereço: ViaCEP (CEP → rua, bairro, cidade) e Nominatim/OpenStreetMap (endereço → latitude e longitude). São os únicos chamados fora do backend |
| `chaves.ts` | Chaves do cache do TanStack Query |
| `index.ts` | Reexporta tudo: `import { imoveisApi, ErroApi } from "@/api"` |

`ErroApi` traz `status`, `message` (o `detail` do Problem Details) e `erros` (erros por campo, no HTTP 400). Nos formulários, `aplicarErrosDoBackend` (em `src/lib/formularios.ts`) coloca esses erros embaixo dos campos certos.

## Autenticação

1. `src/proxy.ts` (o antigo middleware) redireciona para `/login` quem não tem o cookie de sessão. É só uma checagem rápida.
2. Quem decide é o backend: o layout interno (`componentes/layout/estrutura.tsx`) chama `/api/auth/me` e, se receber 401, volta ao login guardando a página em `?proximo=`.

## Estrutura

```
src/
├── api/                 # chamadas ao backend (ver acima)
├── app/
│   ├── (publico)/       # login e cadastro
│   ├── (interno)/       # telas autenticadas: painel, indicadores, imoveis, inquilinos, documentos, configuracoes
│   ├── layout.tsx       # fonte Montserrat, idioma pt-BR
│   ├── provedores.tsx   # TanStack Query e avisos
│   └── globals.css      # tema (cores e fonte)
├── componentes/
│   ├── ui/              # botão, campo, tabela, seção, diálogo, avisos, etiqueta de status
│   ├── layout/          # barra lateral e esqueleto das telas internas
│   ├── imoveis/         # formulário de imóvel
│   ├── inquilinos/      # formulário de inquilino
│   ├── documentos/      # tabela de documentos
│   ├── graficos/        # gráficos dos indicadores (HTML/CSS, sem biblioteca) e tooltip
│   ├── mapa/            # mapas com Leaflet + OpenStreetMap
│   └── tres/            # maquetes 3D com three.js / React Three Fiber
├── lib/                 # formatação (moeda, data, máscaras, CPF) e utilitários de formulário
└── proxy.ts
```

Bibliotecas: TanStack Query (dados do servidor e cache), React Hook Form + Zod (formulários e validação), lucide-react (ícones), Leaflet + react-leaflet (mapas), three + @react-three/fiber + @react-three/drei (3D).

## Visualizações

### Imóveis: lista, mapa e 3D

`/imoveis` tem três visões, escolhidas na URL (`?visao=mapa`, `?visao=3d`) e combináveis com o filtro de status.

- **Mapa:** um marcador por imóvel, no formato da casa da marca e na cor do status, com popup (endereço, status, aluguel, link). Usa os tiles do OpenStreetMap, dessaturados no CSS para os marcadores se destacarem. Imóveis sem localização aparecem listados embaixo, com link para marcar.
- **3D:** os imóveis viram maquetes num "bairro". O formato vem do tipo (casa com telhado, prédio com andares, galpão com telhado em arco, loja com toldo, terreno cercado...) e a cor vem do status. Dá para girar, aproximar, passar o mouse (mostra status e aluguel) e clicar para abrir. Os rótulos são HTML comum posicionado sobre o canvas a cada quadro, para usar a fonte e as cores do site.
- **Detalhe do imóvel:** mapa do local e a maquete girando.

Mapas e cenas 3D usam `window`/WebGL, então são carregados só no navegador (`next/dynamic` com `ssr: false`, em `componentes/mapa/index.tsx` e `componentes/tres/index.tsx`).

### Localização no cadastro

No formulário do imóvel, o CEP completo preenche rua, bairro, cidade e UF (ViaCEP). A seção "Localização no mapa" procura o endereço (Nominatim) e mostra um pino que pode ser arrastado; clicar no mapa também marca. Se ninguém marcar, o local é procurado pelo endereço ao salvar. Se não for encontrado, o imóvel é salvo sem localização.

O endereço do imóvel é enviado a esses dois serviços públicos. A política do Nominatim pede no máximo 1 requisição por segundo, e o sistema faz uma por ação do usuário.

### Indicadores

`/indicadores` calcula tudo no navegador a partir das listas de imóveis e inquilinos (`src/lib/indicadores.ts`, funções puras):

- **Números:** taxa de ocupação (alugados ÷ alugados + vagos; imóveis em manutenção ficam fora da conta), aluguel recebido e parado por mês, tempo médio de casa dos inquilinos.
- **Gráficos:** aluguel da carteira por situação, aluguel por tipo de imóvel, imóveis por cidade e status, e entrada dos inquilinos atuais por mês (últimos 12).

Os gráficos são componentes próprios (`componentes/graficos/graficos.tsx`): barras de até 24px com ponta arredondada, 2px de espaço entre partes, legenda sempre presente com mais de uma série, tooltip no mouse e no teclado, e "Ver dados em tabela" em cada um.

Não há histórico de ocupação porque o backend ainda não guarda as mudanças de status.

## Marca

O símbolo (`componentes/marca.tsx`, favicon em `src/app/icon.svg`, cópia em `docs/marca/simbolo.svg`) é uma casa dividida ao meio pelo **eixo**, com Potenza à esquerda e Vercelli à direita, e o **ponto** no centro. Juntos, ponto e eixo formam uma fechadura, que lembra aluguel. Sobre fundo escuro, a versão `clara` usa branco e azul-claro.

## Tema

Definido em `src/app/globals.css` com `@theme` do Tailwind:

| Token | Cor | Uso |
|---|---|---|
| `vercelli-600` | `#32608A` | Ações: botões, links, foco, aba ativa |
| `potenza-600` | `#235C75` | Estrutura: barra lateral, lado da marca no login, status "Alugado" |
| `tinta`, `linha`, `fundo` | neutros frios | Texto, bordas e fundo |

Status dos imóveis: **Alugado** em Potenza, **Vago** em âmbar (pede atenção, não rende aluguel), **Em manutenção** em cinza.

Fonte: Montserrat (via `next/font/google`, sem requisição externa em produção).

## Decisões

- **Telas internas são componentes de cliente** com TanStack Query: os dados dependem do cookie de sessão e mudam com as ações do usuário. As páginas (`page.tsx`) continuam no servidor só para título e `Suspense`.
- **Filtros na URL** (`/imoveis?status=VAGO`, `/documentos?tipo=CONTRATO`): dá para recarregar e compartilhar o link.
- **O painel calcula os números a partir da lista de imóveis**, para os totais e as listas nunca discordarem.
- **Diálogos com `<dialog>` nativo**: foco preso, Esc e fundo escurecido sem biblioteca.
- **Validação dos dois lados**: Zod dá resposta imediata, o backend continua sendo quem decide (CPF, CEP e limites são os mesmos).

## Testes

```bash
npm test            # unitários e de componentes (Vitest), ~2 s
npm run test:watch  # o mesmo, rodando de novo a cada alteração
npm run test:e2e    # ponta a ponta no navegador (Playwright), ~1 min
```

**Unitários e de componentes** (`src/**/*.test.ts(x)`, ao lado do código testado). Rodam no jsdom com
Testing Library, sem backend:

- `src/lib`: máscaras, CPF, formatação, cálculo dos indicadores, erros do backend nos formulários.
- `src/api`: o cliente HTTP (URL, CSRF, JSON/FormData, Problem Details → `ErroApi`), ViaCEP e Nominatim.
- Formulários de login, cadastro, imóvel e inquilino; proteção de sessão da `Estrutura`; gráficos.

As respostas da API são simuladas com o [MSW](https://mswjs.io) (`testes/servidor.ts`); requisição sem resposta
registrada falha o teste, então nada sai para a rede. `next/navigation` é trocado por um roteador falso
(`testes/next-navigation.ts`) para conferir redirecionamentos. O mapa (Leaflet) e a cena 3D não rodam no jsdom:
ficam cobertos pelo E2E.

**Ponta a ponta** (`e2e/`). O `npm run test:e2e` sobe sozinho um ambiente isolado, em portas que não conflitam
com o de desenvolvimento, e desmonta no fim:

| Peça | Onde |
| --- | --- |
| PostgreSQL descartável | container `pontoeixo-e2e`, porta 5434 |
| Backend | `./mvnw spring-boot:run`, porta 8090 |
| Frontend (build de produção) | porta 3100, pasta `.next-e2e` |

Precisa de Docker e Java 17, e do Chromium do Playwright na primeira vez (`npx playwright install chromium`).
Cada teste cria um usuário novo, então os testes rodam em paralelo sem um ver os dados do outro. ViaCEP,
Nominatim e os mapas do OpenStreetMap respondem com dados fixos (`e2e/fixtures.ts`): o teste não depende da
internet. Os cenários cobrem cadastro/login/logout, CRUD de imóveis com CEP e localização, inquilinos com
entrada e saída, CPF repetido, isolamento entre usuários, mapa, 3D e indicadores. Em caso de falha, o relatório
fica em `playwright-report/` (`npx playwright show-report`).

## Ainda não tem

- Agrupamento de marcadores próximos no mapa (com muitos imóveis na mesma região).
- Histórico de ocupação nos indicadores (depende de o backend registrar as mudanças de status).
