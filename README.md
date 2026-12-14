# PontoEixo

## Arquitetura

```mermaid
flowchart LR
    U(["👤 Usuário"])

    subgraph APRESENTACAO["Camada de Apresentação"]
        FE["Next.js"]
    end

    subgraph BACKEND["Backend / API"]
        BE["Spring Boot<br/>(monólito modular)"]
    end

    subgraph ARMAZENAMENTO["Armazenamento de arquivos"]
        GD["Google Drive<br/>(Drive do próprio usuário)"]
    end

    DB[("PostgreSQL")]

    U -->|HTTPS| FE
    FE -->|REST API| BE
    BE -->|JPA| DB
    BE -->|"Drive API (OAuth do usuário)"| GD
```

| Componente | Tecnologia | Papel |
|---|---|---|
| Apresentação | Next.js | Interface web; o navegador fala com o Next.js, que chama a API |
| Backend / API | Spring Boot | Regras de negócio, autenticação e integração com o Google Drive |
| Banco de dados | PostgreSQL | Dados da aplicação, sessões e tokens do Google |
| Armazenamento de arquivos | Google Drive | Arquivos guardados no Drive de cada usuário |

### Armazenamento no Google Drive do usuário

- O usuário autoriza o acesso ao próprio Drive via OAuth (fluxo separado do login no sistema).
- O refresh token do Google é salvo **criptografado** no PostgreSQL.
- Escopo mínimo: `drive.file` — o app só acessa os arquivos que ele mesmo criou ou que o usuário escolheu.

## Requisitos não funcionais

- Login com sessão (Spring Session no PostgreSQL)
- Todo o tráfego em HTTPS
- Testes unitários e de integração
- Aplicação toda documentada
- Arquitetura de monólito modular
- Containers orquestrados com docker-compose

### Implantação

- **Hoje:** roda só localmente
- **Futuro:** VPS com DNS ativo
- Proxy reverso (Nginx ou Caddy) cuidando do HTTPS
- Health checks via Spring Actuator (`/actuator/health`)
- Testes de fluxo de usuário (E2E)

## Estrutura do repositório

```
PontoEixo/
├── backend/    # API Spring Boot
├── frontend/   # Aplicação Next.js
├── infra/      # Docker, docker-compose e configuração de implantação
└── docs/       # Documentação
```
