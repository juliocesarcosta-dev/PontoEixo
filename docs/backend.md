# Backend do PontoEixo

API REST do PontoEixo, um sistema para o proprietário gerenciar seus **imóveis** e **inquilinos**: onde cada inquilino mora, se cada imóvel está alugado, vago ou em manutenção, e os contratos, relatórios e backups no Google Drive dele.

- **Stack:** Java 17, Spring Boot 4.2, Spring Security, Spring Data JPA, PostgreSQL 18, Flyway, Spring Session JDBC
- **Documentação interativa da API:** <http://localhost:8080/swagger-ui.html> (com a aplicação rodando)

## Sumário

1. [Como rodar](#como-rodar)
2. [Arquitetura: monólito modular](#arquitetura-monólito-modular)
3. [Regras de negócio](#regras-de-negócio)
4. [Autenticação e CSRF](#autenticação-e-csrf-guia-para-o-frontend)
5. [Endpoints](#endpoints)
6. [Google Drive](#google-drive)
7. [Configuração](#configuração)
8. [Testes](#testes)
9. [Banco de dados](#banco-de-dados)
10. [Decisões e próximos passos](#decisões-e-próximos-passos)

---

## Como rodar

Pré-requisitos: **JDK 17+** e **Docker**.

### Opção 1 — Banco no Docker, backend pela IDE ou terminal (dia a dia)

```bash
docker compose -f infra/docker-compose.yml up -d postgres
```

```bash
cd backend && ./mvnw spring-boot:run
```

No IntelliJ, rode a classe `BackendApplication`. A aplicação sobe em <http://localhost:8080> e o Flyway cria as tabelas sozinho na primeira execução.

### Opção 2 — Tudo no Docker

```bash
docker compose -f infra/docker-compose.yml up -d --build
```

Para mudar senhas e credenciais, copie `infra/.env.example` para `infra/.env` e preencha.

### Opção 3 — Sem configurar banco nenhum

```bash
cd backend && ./mvnw spring-boot:test-run
```

Sobe a aplicação com um PostgreSQL temporário criado pelo Testcontainers (classe `TestBackendApplication`). Os dados somem quando a aplicação para.

### Conferindo se subiu

```bash
curl http://localhost:8080/actuator/health
```

---

## Arquitetura: monólito modular

É uma aplicação só (um `.jar`, um banco), mas dividida em **módulos** com fronteiras claras. Cada subpacote direto de `pontoeixo.backend` é um módulo:

| Módulo | Responsabilidade | Usa |
|---|---|---|
| `compartilhado` | Exceções, tratamento de erros (Problem Details), relógio, OpenAPI | — |
| `usuario` | Cadastro, login por sessão, configuração de segurança | compartilhado |
| `imovel` | CRUD de imóveis e regras de status | usuario, compartilhado |
| `inquilino` | CRUD de inquilinos e em qual imóvel cada um mora | imovel, usuario, compartilhado |
| `drive` | Conexão OAuth com o Google Drive e envio de arquivos | usuario, compartilhado |
| `documento` | Contratos, relatórios e backups | drive, imovel, inquilino, usuario, compartilhado |

```mermaid
flowchart LR
    documento --> drive
    documento --> inquilino
    documento --> imovel
    inquilino --> imovel
    imovel --> usuario
    inquilino --> usuario
    drive --> usuario
    documento --> usuario
```

**Regras dos módulos** (conferidas automaticamente pelo `ModularidadeTest`, com o [Spring Modulith](https://spring.io/projects/spring-modulith)):

- Um módulo só usa as classes **públicas** de outro. Repositórios, controllers e clientes HTTP são *package-private* (sem `public`), então ficam invisíveis fora do módulo.
- Não existe dependência circular. Por isso o módulo de imóveis **não conhece** inquilinos: é o `InquilinoService` que avisa o `ImovelService` quando alguém entra ou sai (`registrarEntrada` / `registrarSaida`).
- As entidades se ligam **por id**, não por relacionamento JPA (`Inquilino.imovelId`, e não `@ManyToOne Imovel`). Isso mantém os módulos independentes, e o banco continua garantindo a integridade com chaves estrangeiras.

Dentro de cada módulo a organização é sempre a mesma: `Entidade`, `EntidadeRepository`, `EntidadeService` (regras e transações), `EntidadeController` (HTTP) e DTOs `...Request` / `...Response` (o que entra e sai da API; entidades nunca vão direto para o JSON).

O `ModularidadeTest` também gera diagramas dos módulos em PlantUML em `backend/target/spring-modulith-docs/`.

---

## Regras de negócio

### Isolamento por proprietário

Cada proprietário vê **somente os próprios dados**. Toda consulta filtra pelo id do usuário logado. Pedir o id de um imóvel de outra pessoa devolve **404**, não 403, para ninguém descobrir que aquele id existe.

### Status do imóvel

```mermaid
stateDiagram-v2
    [*] --> VAGO: imóvel cadastrado
    VAGO --> ALUGADO: primeiro inquilino vinculado
    ALUGADO --> VAGO: último inquilino sai
    VAGO --> EM_MANUTENCAO: PATCH status
    EM_MANUTENCAO --> VAGO: PATCH status
```

- `ALUGADO` e `VAGO` **não são definidos à mão**: dependem dos inquilinos vinculados.
- Só um imóvel **vago** entra em manutenção.
- Um imóvel **em manutenção** não recebe inquilinos.
- Um imóvel **alugado** não pode ser removido.
- Um imóvel pode ter **vários inquilinos** (ex.: dividem o apartamento).

Essas regras ficam nos métodos da entidade `Imovel` (`ocupar`, `desocupar`, `colocarEmManutencao`, `liberarDaManutencao`), não espalhadas pelos serviços.

### Inquilinos

- O CPF é validado (dígitos verificadores) e é **único por proprietário**. Ele é guardado só com números e devolvido formatado (`529.982.247-25`).
- Um inquilino pode existir **sem imóvel**: cadastrado antes de se mudar, ou depois de sair.
- Trocar o `imovelId` num `PUT` é uma **mudança de imóvel**: o novo fica alugado e o antigo volta a vago, se ficou sem ninguém.
- Se a `dataEntrada` não for informada, vale a data de hoje.

### Documentos

- **Contrato:** arquivo enviado pelo usuário (PDF, Word, JPG ou PNG, até 10 MB), ligado a um inquilino.
- **Relatório:** CSV com todos os imóveis, o status e os inquilinos de cada um. Dá para baixar direto ou salvar no Drive. Ele usa `;` e BOM UTF-8, para abrir certo no Excel em português, e neutraliza fórmulas (proteção contra *CSV injection*).
- **Backup:** JSON com todos os imóveis, inquilinos e documentos, salvo no Drive. Tem um campo `versao` para uma futura restauração.

---

## Autenticação e CSRF (guia para o frontend)

O login é por **sessão**, não por JWT. Depois do login, o navegador guarda o cookie `PONTOEIXO_SESSAO` (HttpOnly, SameSite=Lax) e o envia sozinho nas próximas requisições. As sessões ficam no PostgreSQL (Spring Session JDBC), então **sobrevivem a reinícios** do backend. Elas expiram depois de 8 horas sem uso.

Como cookies são enviados automaticamente, a API exige um **token CSRF** em toda requisição que altera dados (`POST`, `PUT`, `PATCH`, `DELETE`). O padrão é o *double submit cookie*:

```mermaid
sequenceDiagram
    participant F as Frontend
    participant B as Backend
    F->>B: GET /api/auth/csrf
    B-->>F: Set-Cookie: XSRF-TOKEN=abc
    F->>B: POST /api/auth/login (cabeçalho X-XSRF-TOKEN: abc)
    B-->>F: 200 + Set-Cookie: PONTOEIXO_SESSAO=...
    F->>B: GET /api/imoveis (cookie de sessão vai sozinho)
    B-->>F: 200 [imóveis]
```

Em código (com `fetch`):

```ts
function lerCookie(nome: string) {
  return document.cookie.split("; ").find((c) => c.startsWith(nome + "="))?.split("=")[1];
}

await fetch("/api/auth/csrf", { credentials: "include" });

await fetch("/api/auth/login", {
  method: "POST",
  credentials: "include",
  headers: { "Content-Type": "application/json", "X-XSRF-TOKEN": lerCookie("XSRF-TOKEN")! },
  body: JSON.stringify({ email, senha }),
});
```

> O Axios faz isso sozinho: ele lê o cookie `XSRF-TOKEN` e manda o cabeçalho `X-XSRF-TOKEN`, desde que use `withCredentials: true`.

Sem sessão, a API responde **401** (nunca redireciona para uma tela de login). Sem o token CSRF, ela responde **403**.

---

## Endpoints

Todos devolvem JSON. Os erros seguem o formato [Problem Details (RFC 9457)](https://www.rfc-editor.org/rfc/rfc9457):

```json
{
  "type": "about:blank",
  "title": "Dados inválidos",
  "status": 400,
  "detail": "Um ou mais campos estão inválidos",
  "erros": { "cpf": "CPF inválido" }
}
```

| Status | Quando |
|---|---|
| 400 | Campos inválidos (`erros` diz quais) |
| 401 | Sem login, ou e-mail/senha errados |
| 403 | Sem token CSRF |
| 404 | Não existe, ou é de outro proprietário |
| 409 | E-mail ou CPF já cadastrado |
| 413 | Arquivo maior que 10 MB |
| 422 | Regra de negócio violada (ex.: remover imóvel alugado) |
| 502 | O Google falhou |

### Autenticação — `/api/auth`

| Método | Rota | Descrição |
|---|---|---|
| GET | `/api/auth/csrf` | Gera o cookie `XSRF-TOKEN` (público) |
| POST | `/api/auth/registro` | Cria a conta: `{nome, email, senha}` (público) |
| POST | `/api/auth/login` | Login: `{email, senha}` (público) |
| GET | `/api/auth/me` | Usuário logado |
| POST | `/api/auth/logout` | Encerra a sessão (204) |

### Imóveis — `/api/imoveis`

| Método | Rota | Descrição |
|---|---|---|
| GET | `/api/imoveis?status=VAGO` | Lista (filtro opcional por status) |
| GET | `/api/imoveis/resumo` | `{total, vagos, alugados, emManutencao}` |
| GET | `/api/imoveis/{id}` | Detalhe |
| POST | `/api/imoveis` | Cadastra (começa `VAGO`) |
| PUT | `/api/imoveis/{id}` | Edita os dados |
| PATCH | `/api/imoveis/{id}/status` | `{status: "EM_MANUTENCAO"}` ou `{status: "VAGO"}` |
| DELETE | `/api/imoveis/{id}` | Remove (não pode estar alugado) |

Exemplo de corpo do `POST`/`PUT`:

```json
{
  "apelido": "Apto Centro",
  "tipo": "APARTAMENTO",
  "endereco": {
    "logradouro": "Rua das Flores", "numero": "120", "complemento": "Apto 3",
    "bairro": "Centro", "cidade": "Campinas", "uf": "SP", "cep": "13010-100"
  },
  "valorAluguel": 1500.00,
  "observacoes": "Aceita pet",
  "localizacao": { "latitude": -22.9056, "longitude": -47.0608 }
}
```

`localizacao` é opcional (pode ser `null`): é a posição do imóvel no mapa, em graus decimais. O frontend a obtém pelo endereço (OpenStreetMap) ou pelo pino que o usuário arrasta. Latitude e longitude vêm juntas; enviar o imóvel sem `localizacao` apaga a marcação.

Tipos: `CASA`, `APARTAMENTO`, `KITNET`, `SALA_COMERCIAL`, `LOJA`, `GALPAO`, `TERRENO`, `OUTRO`.

### Inquilinos — `/api/inquilinos`

| Método | Rota | Descrição |
|---|---|---|
| GET | `/api/inquilinos?imovelId=1` | Lista (filtro opcional pelo imóvel) |
| GET | `/api/inquilinos/{id}` | Detalhe, com o imóvel onde mora |
| POST | `/api/inquilinos` | Cadastra; com `imovelId`, o imóvel fica `ALUGADO` |
| PUT | `/api/inquilinos/{id}` | Edita; trocar `imovelId` = mudança de imóvel |
| POST | `/api/inquilinos/{id}/saida` | Sai do imóvel (continua cadastrado) |
| DELETE | `/api/inquilinos/{id}` | Remove |

```json
{
  "nome": "Carlos Lima",
  "cpf": "529.982.247-25",
  "email": "carlos@email.com",
  "telefone": "(19) 99999-0000",
  "imovelId": 1,
  "dataEntrada": "2026-03-01"
}
```

### Documentos

| Método | Rota | Descrição |
|---|---|---|
| GET | `/api/documentos?tipo=CONTRATO&inquilinoId=1` | Lista (filtros opcionais) |
| POST | `/api/inquilinos/{id}/contratos` | Envia contrato (`multipart/form-data`, campo `arquivo`) ao Drive |
| GET | `/api/relatorios/imoveis` | Baixa o relatório em CSV |
| POST | `/api/relatorios/imoveis/drive` | Gera o relatório e salva no Drive |
| POST | `/api/backups` | Gera o backup em JSON e salva no Drive |

### Google Drive — `/api/drive`

| Método | Rota | Descrição |
|---|---|---|
| GET | `/api/drive/conexao` | `{disponivel, conectado, conectadoEm}` |
| POST | `/api/drive/conexao` | Devolve `{urlAutorizacao}`: o frontend redireciona o usuário para ela |
| GET | `/api/drive/callback` | Para onde o Google volta (o navegador chama, não o frontend) |
| DELETE | `/api/drive/conexao` | Desconecta e revoga o acesso |

### Operação

| Rota | Descrição |
|---|---|
| `/actuator/health` | Health check (público), usado pelo monitoramento |
| `/swagger-ui.html` | Documentação interativa |
| `/v3/api-docs` | Especificação OpenAPI em JSON |

---

## Google Drive

Os arquivos vão para o **Drive do próprio usuário**, numa pasta `PontoEixo` que o sistema cria no primeiro envio (e recria se o usuário apagar).

### Como a conexão funciona

```mermaid
sequenceDiagram
    participant U as Navegador
    participant F as Frontend
    participant B as Backend
    participant G as Google
    F->>B: POST /api/drive/conexao
    B-->>F: { urlAutorizacao } (state aleatório guardado na sessão)
    F->>U: redireciona para a urlAutorizacao
    U->>G: usuário autoriza o PontoEixo
    G->>U: redireciona para /api/drive/callback?code=...&state=...
    U->>B: GET /api/drive/callback
    B->>B: confere o state
    B->>G: troca o code por tokens
    B->>B: guarda o refresh token criptografado (AES-256-GCM)
    B-->>U: redireciona para FRONTEND_URL/configuracoes?drive=conectado
```

Pontos de segurança:

- **Escopo `drive.file`:** o sistema só enxerga os arquivos que ele mesmo criou. Não lê o resto do Drive.
- **Refresh token criptografado** no banco (coluna `refresh_token_criptografado`). Sem `CRIPTO_CHAVE` e `CRIPTO_SALT`, a integração fica desligada; o token nunca é gravado em texto puro.
- **Parâmetro `state`:** impede que alguém conecte o Drive dele à conta de outra pessoa.
- **Desconectar** revoga o acesso no Google, além de apagar a conexão local.

### Configurando no Google Cloud

1. Em <https://console.cloud.google.com>, crie um projeto e ative a **Google Drive API**.
2. Em **APIs e serviços → Tela de consentimento OAuth**, configure o app (tipo *Externo*) e adicione seu e-mail como usuário de teste.
3. Em **Credenciais → Criar credenciais → ID do cliente OAuth**, escolha *Aplicativo da Web* e cadastre como URI de redirecionamento: `http://localhost:8080/api/drive/callback`
4. Coloque o ID e o segredo em `GOOGLE_CLIENT_ID` e `GOOGLE_CLIENT_SECRET`, e gere a chave de criptografia:

```bash
openssl rand -base64 32
```

```bash
openssl rand -hex 16
```

O primeiro valor vai em `CRIPTO_CHAVE` e o segundo em `CRIPTO_SALT`.

> **Atenção:** se a `CRIPTO_CHAVE` ou o `CRIPTO_SALT` mudarem, os tokens salvos não podem mais ser lidos e cada usuário precisa conectar o Drive de novo.

---

## Configuração

Tudo vem de variáveis de ambiente (veja `backend/src/main/resources/application.yaml` e `infra/.env.example`):

| Variável | Padrão | Para que serve |
|---|---|---|
| `DB_URL` | `jdbc:postgresql://localhost:5432/pontoeixo` | Endereço do banco |
| `DB_USUARIO` / `DB_SENHA` | `pontoeixo` / `pontoeixo` | Credenciais do banco |
| `COOKIE_SEGURO` | `false` | `true` atrás de HTTPS: o cookie de sessão só trafega criptografado |
| `FRONTEND_URL` | `http://localhost:3000` | Para onde o callback do Drive volta |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | vazio | Credenciais OAuth do Google |
| `GOOGLE_REDIRECT_URI` | `http://localhost:8080/api/drive/callback` | Callback cadastrado no Google |
| `CRIPTO_CHAVE` / `CRIPTO_SALT` | vazio | Criptografia dos refresh tokens |

Sem as variáveis do Google, o sistema funciona normalmente; só as rotas que usam o Drive respondem 422 com uma mensagem explicando.

---

## Testes

```bash
cd backend && ./mvnw test
```

O Docker precisa estar rodando: os testes de integração sobem um PostgreSQL de verdade com o Testcontainers.

| Tipo | O que testa | Exemplos |
|---|---|---|
| **Unitário** (sem Spring) | Regras de negócio isoladas, com dependências simuladas pelo Mockito | `ImovelTest`, `ImovelServiceTest`, `InquilinoServiceTest`, `DocumentoServiceTest`, `DriveServiceTest`, `RelatorioImoveisCsvTest`, `CriptografiaDeTokensTest` |
| **Cliente HTTP** | As chamadas ao Google contra um servidor simulado (`MockRestServiceServer`) | `GoogleOAuthClientTest`, `GoogleDriveClientTest` |
| **Integração** | A API de ponta a ponta: HTTP → segurança → validação → serviço → PostgreSQL | `AutenticacaoIntegracaoTest`, `ImoveisEInquilinosIntegracaoTest`, `DocumentosIntegracaoTest`, `DriveIntegracaoTest` |
| **Arquitetura** | Fronteiras entre módulos | `ModularidadeTest` |

Os testes de integração herdam de `TesteDeIntegracao`, que tem atalhos como `novoUsuarioLogado()` (cria uma conta e devolve o cookie de sessão) e `csrf()` (manda o token CSRF como o frontend manda). Nenhum teste chama o Google de verdade.

Para rodar só uma classe:

```bash
cd backend && ./mvnw test -Dtest=InquilinoServiceTest
```

---

## Banco de dados

O esquema é versionado com o **Flyway**, em `backend/src/main/resources/db/migration/`. O Hibernate só *valida* (`ddl-auto: validate`); quem cria e altera tabelas são as migrações.

| Migração | Conteúdo |
|---|---|
| `V1__criar_tabelas_de_sessao.sql` | Tabelas do Spring Session (`spring_session`, `spring_session_attributes`) |
| `V2__criar_usuarios.sql` | `usuarios` |
| `V3__criar_imoveis_e_inquilinos.sql` | `imoveis`, `inquilinos` |
| `V4__criar_documentos_e_conexoes_drive.sql` | `documentos`, `conexoes_drive` |
| `V5__adicionar_localizacao_aos_imoveis.sql` | `latitude` e `longitude` em `imoveis` (opcionais, sempre juntas) |

```mermaid
erDiagram
    usuarios ||--o{ imoveis : possui
    usuarios ||--o{ inquilinos : cadastra
    usuarios ||--o| conexoes_drive : conecta
    usuarios ||--o{ documentos : possui
    imoveis ||--o{ inquilinos : "mora em"
    inquilinos ||--o{ documentos : "contrato de"
```

> **Nunca edite uma migração que já rodou.** Para mudar o esquema, crie uma nova (`V6__...sql`). O Flyway recusa subir se uma migração antiga mudar.

O banco também garante as regras críticas: `ON DELETE RESTRICT` impede apagar um imóvel que ainda tem inquilinos, `UNIQUE (proprietario_id, cpf)` impede CPF repetido e há `CHECK` nos status.

---

## Decisões e próximos passos

**Por que sessão e não JWT?** O frontend e o backend são do mesmo sistema. Com sessão, o logout é imediato (a sessão é apagada no banco), o cookie HttpOnly não fica exposto a JavaScript e não é preciso lidar com expiração e renovação de tokens no frontend.

**Por que ids e não `@ManyToOne` entre módulos?** Para os módulos poderem mudar sem quebrar uns aos outros, e para deixar explícito, no código, quem depende de quem.

**Ainda não implementado:**

- Restaurar a partir de um backup (o formato já tem `versao` para isso)
- Paginação nas listagens (hoje devolvem tudo, o que serve para dezenas ou centenas de registros)
- Limite de tentativas de login (proteção contra força bruta), importante antes de expor na internet
- Proxy reverso com HTTPS, previsto para a fase da VPS
