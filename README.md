# SoliGest — Sistema de Gestão Solidária

<p align="center">
  <img src="https://img.shields.io/badge/Curso-Bacharelado%20em%20Sistemas%20de%20Informação-blue?style=for-the-badge" alt="Curso">
  <img src="https://img.shields.io/badge/Instituição-IFAL%20Campus%20Maceió-red?style=for-the-badge" alt="Instituição">
</p>

O **SoliGest** é uma aplicação web para a gestão de organizações do terceiro setor (ONGs). Ele substitui controles manuais e planilhas por um sistema único, seguro e rastreável para voluntários, doações financeiras, suprimentos e atendimentos sociais.

Projeto da disciplina de **Projeto Integrador** do curso de Bacharelado em Sistemas de Informação do **Instituto Federal de Alagoas (IFAL), Campus Maceió**.

## Integrantes

| Integrante | Responsabilidade |
|---|---|
| Emerson Gomes Vanderlei da Silva | Arquitetura e camada de dados, UC-01 (Voluntários), doações financeiras |
| Fernando Gabriel | UC-02 (Suprimentos) e UC-03 (Atendimentos Sociais) |

## Funcionalidades

| Módulo | O que faz |
|---|---|
| **Autenticação** | Login do gestor com JWT e limite de tentativas. Todas as rotas de negócio exigem login. |
| **Voluntários (UC-01)** | Cadastro com validação de CPF, bloqueio de CPF duplicado, edição, inativação e reativação. CPF e contatos aparecem mascarados na listagem (LGPD). |
| **Doações financeiras** | Registro por PIX, transferência ou boleto, doação anônima, comprovante em PDF e correção por estorno (nunca por exclusão). |
| **Suprimentos (UC-02)** | Entrada de doações físicas, triagem com máquina de estados (Recebido → Em triagem → Disponível → Entregue, ou Descartado com motivo), histórico de cada mudança, bloqueio de itens vencidos e saldo por categoria. |
| **Atendimentos sociais (UC-03)** | Agenda por dia, semana e mês, bloqueio de choque de horário do voluntário e da sala, sugestão de horários livres e ciclo de status (Agendado, Confirmado, Realizado, Cancelado). |
| **Dashboard** | Indicadores do mês: voluntários ativos, arrecadação comparada ao mês anterior, estoque disponível e atendimentos. |
| **Relatórios** | Arrecadação, estoque, horas de voluntariado e atendimentos realizados, em JSON, CSV ou PDF. |

## Telas

| Dashboard | Agenda de atendimentos |
|---|---|
| ![Dashboard](Documentacao/capturas/02-dashboard.png) | ![Agenda](Documentacao/capturas/05-agenda-semana.png) |

| Suprimentos | Celular |
|---|---|
| ![Suprimentos](Documentacao/capturas/04-suprimentos.png) | ![Dashboard no celular](Documentacao/capturas/08-mobile-dashboard.png) |

As demais capturas (login, voluntários, doações, relatórios e agenda no celular) estão em [`Documentacao/capturas/`](Documentacao/capturas/).

## Tecnologias

| Camada | Tecnologias |
|---|---|
| Front-end | React 18, Vite, React Router, Axios, Lucide Icons |
| Back-end | Node.js 24, Express 5, Sequelize 6, JWT, bcrypt, Helmet, express-rate-limit |
| Banco de dados | MySQL 8.4 |
| Infraestrutura | Docker e Docker Compose (API, front-end servido pelo Nginx e banco) |
| Testes | Jest e Supertest (unitários e de integração), Playwright (end to end), Postman |
| Qualidade | ESLint, Prettier, EditorConfig |
| Suporte | Figma, Git e GitHub, VS Code, LaTeX |

---

## Como rodar com Docker (recomendado)

Pré-requisitos: [Git](https://git-scm.com/) e [Docker](https://www.docker.com/) com Docker Compose.

**1. Clonar o repositório**

```bash
git clone https://github.com/egvs2/SOLIGEST.git
cd SOLIGEST
```

**2. Criar o arquivo de configuração**

```bash
cp .env.example .env        # no Prompt do Windows: copy .env.example .env
```

Abra o `.env` e troque pelo menos `JWT_SECRET`, `ADMIN_SENHA` e as senhas do banco (veja a tabela de variáveis abaixo).

**3. Subir os contêineres**

```bash
docker compose up -d --build
```

Isso sobe três serviços: `soligest_db` (MySQL), `soligest_app` (API) e `soligest_frontend` (front-end).

**4. Criar as tabelas e os dados iniciais**

```bash
docker compose exec app npm run db:migrate
docker compose exec app npm run db:seed
```

O seed cria o gestor administrador com o `ADMIN_EMAIL` e a `ADMIN_SENHA` do `.env`. Fora de produção, cria também dados de demonstração: voluntários, suprimentos, doações e atendimentos.

**5. Acessar**

| Serviço | Endereço |
|---|---|
| Sistema (front-end) | http://localhost:5173 |
| API | http://localhost:3000/api |
| Verificação de saúde da API | http://localhost:3000/health |

Entre com o `ADMIN_EMAIL` e a `ADMIN_SENHA` definidos no `.env`. Com o `.env.example` sem alterações, isso é `admin@soligest.local` / `troque_esta_senha`.

**Comandos úteis**

```bash
docker compose logs -f app       # logs da API
docker compose down              # para os contêineres (os dados do banco ficam no volume)
docker compose down -v           # para e apaga também o banco
```

## Variáveis de ambiente

Todas ficam no `.env` da raiz. O `.env.example` traz um valor de exemplo para cada uma.

| Variável | Para que serve | Exemplo |
|---|---|---|
| `APP_PORT` | Porta da API (se a plataforma definir `PORT`, ela tem prioridade) | `3000` |
| `NODE_ENV` | Ambiente (`development`, `test` ou `production`). Em `production` os dados de demonstração não são criados. | `development` |
| `DB_HOST` | Endereço do MySQL: `db` dentro do Docker, `localhost` fora dele | `db` |
| `DB_PORT` | Porta do MySQL | `3306` |
| `DB_NAME` | Nome do banco | `soligest` |
| `DB_USER` / `DB_PASSWORD` | Usuário e senha da aplicação no banco | `soligest_user` |
| `DB_ROOT_PASSWORD` | Senha do root do MySQL (usada pelo Docker e pelos testes) | — |
| `DB_LOGGING` | Mostra o SQL gerado no console (só em desenvolvimento) | `false` |
| `DB_SYNC` | Ajusta as tabelas pelos modelos (só em desenvolvimento). O normal é usar migrations. | `false` |
| `JWT_SECRET` | Segredo de assinatura do token. Use um valor longo e aleatório. | — |
| `JWT_EXPIRES_IN` | Validade do token | `8h` |
| `CORS_ORIGIN` | Endereço do front-end autorizado a chamar a API. Para vários, separe por vírgula. | `http://localhost:5173` |
| `TRUST_PROXY` | Quantos proxies ficam na frente da API (1 no Railway), para o limite de login usar o IP real. Vazio localmente. | `1` |
| `ADMIN_NOME` / `ADMIN_EMAIL` / `ADMIN_SENHA` | Gestor criado pelo seed (senha com no mínimo 8 caracteres) | `admin@soligest.local` |
| `ATENDIMENTO_ABERTURA` / `ATENDIMENTO_FECHAMENTO` | Horário de funcionamento para agendamentos | `08:00` / `18:00` |
| `ATENDIMENTO_DIAS` | Dias de atendimento (0 = domingo … 6 = sábado) | `1,2,3,4,5` |
| `VITE_API_URL` | Endereço da API usado pelo front-end (lido na hora do build) | `http://localhost:3000/api` |
| `FRONTEND_PORT` | Porta do front-end no Docker | `5173` |

## Publicar na internet

O passo a passo para publicar a API e o banco no Railway e o front-end na Vercel está em [`DEPLOY.md`](DEPLOY.md).

## Banco de dados: migrations e seeds

As tabelas são criadas só por migrations. Dentro do Docker, use `docker compose exec app` antes de cada comando. Fora do Docker, use `DB_HOST=localhost` no `.env`.

```bash
npm run db:migrate          # cria ou atualiza as tabelas
npm run db:migrate:undo     # desfaz a última migration
npm run db:seed             # gestor administrador e dados de demonstração
npm run db:seed:undo        # desfaz todos os seeds (inclusive o gestor administrador)
```

## Como rodar sem Docker

Pré-requisitos: Node.js 24 ou superior e um MySQL 8 em execução.

```bash
npm install
npm run db:migrate && npm run db:seed
npm run dev                          # API em http://localhost:3000

cd frontend
cp .env.example .env                 # VITE_API_URL apontando para a API
npm install
npm run dev                          # front-end em http://localhost:5173
```

## Testes

Os testes usam um banco separado (`soligest_test`) no MySQL do Docker, e os dados de desenvolvimento não são tocados. O banco precisa estar rodando (`docker compose up -d db`) e o `.env` precisa ter `DB_ROOT_PASSWORD`.

```bash
npm test                 # unitários e de integração (Jest + Supertest)
npm run test:coverage    # com relatório de cobertura (pasta coverage/)
npm run test:e2e         # end to end no navegador (Playwright): sobe a API na porta 3001 e o front na 5174 sozinho
npm run lint             # ESLint
```

Na primeira vez, instale o navegador do Playwright: `cd frontend && npx playwright install chromium`.

A coleção do Postman fica em [`tests/postman/SoliGest.postman_collection.json`](tests/postman/SoliGest.postman_collection.json). Depois de importar, ajuste as variáveis `baseUrl`, `email` e `senha`. O login grava o token sozinho.

## Rotas da API

Todas começam com `/api`. Com exceção do login, todas exigem o cabeçalho `Authorization: Bearer <token>`. Os erros seguem o formato `{ "erro": { "codigo", "mensagem", "campos" } }`.

| Método | Rota | Descrição |
|---|---|---|
| POST | `/auth/login` | Login do gestor (devolve o token) |
| GET | `/auth/me` | Dados do gestor logado |
| POST | `/voluntarios` | Cadastrar voluntário |
| GET | `/voluntarios` | Listar (nome, status, área de atuação e paginação) |
| GET | `/voluntarios/:id` | Detalhe |
| PUT | `/voluntarios/:id` | Atualizar |
| PATCH | `/voluntarios/:id/status` | Inativar ou reativar |
| POST | `/doacoes` | Registrar doação financeira |
| GET | `/doacoes` | Listar (período, forma de pagamento, anônima, status) |
| GET | `/doacoes/:id` | Detalhe |
| GET | `/doacoes/:id/comprovante` | Comprovante (JSON ou PDF) |
| PATCH | `/doacoes/:id/status` | Estornar com motivo |
| POST | `/suprimentos` | Registrar entrada |
| GET | `/suprimentos` | Listar (categoria, status, localização, vencimento próximo) |
| GET | `/suprimentos/saldo` | Saldo disponível por categoria |
| GET | `/suprimentos/:id` | Detalhe com histórico de status |
| PATCH | `/suprimentos/:id/status` | Avançar na triagem ou descartar |
| POST | `/atendimentos` | Agendar atendimento |
| GET | `/atendimentos` | Agenda do período (voluntário, sala, status) |
| GET | `/atendimentos/disponibilidade` | Horários livres de um voluntário ou sala |
| GET | `/atendimentos/:id` | Detalhe |
| PUT | `/atendimentos/:id` | Reagendar |
| PATCH | `/atendimentos/:id/status` | Confirmar, realizar ou cancelar |
| GET | `/dashboard` | Indicadores do painel |
| GET | `/relatorios/arrecadacao` | Arrecadação do período |
| GET | `/relatorios/estoque` | Estoque |
| GET | `/relatorios/horas-voluntarios` | Horas de voluntariado |
| GET | `/relatorios/atendimentos` | Atendimentos realizados |

Os relatórios aceitam `formato=json`, `csv` ou `pdf`.

## Arquitetura

O sistema é organizado em camadas:

1. **Apresentação:** React (`frontend/`), responsivo, consome a API REST.
2. **Aplicação:** Express (`src/`), dividida em rotas, controllers, services (regras de negócio), validators e repositories.
3. **Dados:** MySQL acessado pelo Sequelize, com o esquema versionado por migrations.

```
src/
  routes/        rotas da API
  controllers/   recebem a requisição e devolvem a resposta
  services/      regras de negócio
  validators/    validação das entradas
  repositories/  acesso aos dados
  models/        modelos do Sequelize
  database/      migrations e seeds
  middlewares/   autenticação e tratamento de erros
frontend/src/
  pages/         telas
  components/    componentes reutilizáveis
  services/      chamadas à API
tests/           unitários, integração, apoio ao E2E e coleção Postman
frontend/e2e/    testes end to end (Playwright)
```

## Segurança e LGPD

- Senhas guardadas só como hash (bcrypt), e nenhuma resposta da API devolve senha ou hash.
- Login com JWT, com limite de tentativas contra força bruta.
- Cabeçalhos de segurança com Helmet e CORS restrito ao endereço do front-end.
- CPF mascarado na listagem de voluntários, na API e na tela. E-mail e telefone também aparecem mascarados na tela de listagem.
- O nome do doador anônimo não é gravado, então não aparece em telas, comprovantes nem relatórios.
- Erros inesperados aparecem só no log do servidor. A resposta traz uma mensagem genérica.
- Segredos ficam no `.env`, que não é versionado.

## Documentação

- [`PLANNER/`](PLANNER/): planejamento por fases, com as decisões tomadas em cada uma.
- [`Documentacao/`](Documentacao/): Termo de Abertura do Projeto (TAP), levantamento de requisitos e especificação (AV2).
