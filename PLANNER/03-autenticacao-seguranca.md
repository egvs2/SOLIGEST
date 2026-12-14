# Fase 03: Autenticação e Segurança

**Responsável:** Equipe
**Sprint:** 2 (semanas 4–6)
**Requisitos relacionados:** RNF-04 (LGPD) e as pré-condições de UC-01, UC-02 e UC-03
**Depende de:** Fases 01 e 02

## Objetivo
Garantir que só gestores autenticados com JWT válido usem o sistema, como exigem as pré-condições dos três casos de uso, e aplicar as proteções de dados pedidas pela LGPD.

## Tarefas

### 3.1 Login
- [ ] Criar a rota pública de login, que recebe e-mail e senha.
- [ ] Buscar o gestor pelo e-mail e comparar a senha informada com o hash salvo.
- [ ] Em caso de falha, responder 401 com mensagem genérica ("e-mail ou senha inválidos"), sem revelar qual dos dois está errado.
- [ ] Em caso de sucesso, gerar um JWT contendo só o id e o nome do gestor, assinado com o segredo do ambiente e com prazo de expiração (sugestão: 8 horas, um turno de trabalho).
- [ ] Devolver o token e os dados básicos do gestor, sem o hash da senha.

### 3.2 Middleware de autenticação
- [ ] Ler o token do cabeçalho de autorização, no formato "Bearer".
- [ ] Token ausente, mal formado, com assinatura inválida ou expirado recebe a resposta 401.
- [ ] Token válido: anexar o id do gestor à requisição, para uso nos controllers (por exemplo, para registrar o autor de uma mudança de status).

### 3.3 Proteção das rotas
- [ ] Aplicar o middleware em todas as rotas de voluntários, suprimentos, atendimentos, doações, dashboard e relatórios.
- [ ] Deixar públicas só a rota de login e a rota de saúde.
- [ ] Criar uma rota que devolve os dados do gestor logado, para o front-end validar a sessão ao abrir.

### 3.4 Proteção contra abuso
- [ ] Limitar as tentativas de login por IP em um intervalo de tempo, para dificultar ataques de força bruta.
- [ ] Adicionar cabeçalhos HTTP de segurança com uma biblioteca própria para isso.
- [ ] Limitar o tamanho do corpo das requisições.

### 3.5 LGPD
- [ ] Mapear os dados pessoais tratados: CPF, e-mail e telefone de voluntários, nome de beneficiários e nome de doadores.
- [ ] Mascarar o CPF nas listagens (exibir só parte dos dígitos). O CPF completo aparece só na consulta individual.
- [ ] Nunca registrar senha, token ou CPF nos logs.
- [ ] Respeitar a doação anônima: quando marcada, o nome do doador não é exibido em listagens nem em relatórios.
- [ ] Garantir que erros nunca exponham detalhes internos (consultas SQL, estrutura de tabelas).

## Critério de conclusão
- [ ] Login com credenciais corretas devolve um token. Com credenciais erradas, devolve 401.
- [ ] Qualquer rota de negócio sem token devolve 401.
- [ ] Token expirado ou adulterado devolve 401.
- [ ] Nenhuma resposta da API contém hash de senha.
- [ ] As listagens exibem o CPF mascarado.

## Decisões
## Decisões
- **Expiração e payload do JWT:** token com validade de `8h` (`JWT_EXPIRES_IN=8h`), equivalente a um turno de trabalho, carregando apenas `id` e `nome` do gestor no payload.
- **Proteção contra força bruta (`express-rate-limit`):** máximo de `10` tentativas falhas de login por IP em uma janela de `15 minutos` (`windowMs: 15 * 60 * 1000`, `skipSuccessfulRequests: true`), retornando HTTP `429` (`MUITAS_TENTATIVAS`).
- **Cabeçalhos HTTP de segurança (`helmet`):** ativado globalmente em `src/app.js` para aplicar políticas padrão de CSP, `X-Frame-Options`, `X-Content-Type-Options` e HSTS.
- **Limite do corpo das requisições:** mantido em `100kb` no `express.json({ limit: '100kb' })`.
- **Proteção centralizada das rotas:** aplicada via middleware `autenticar` (`Authorization: Bearer <token>`) em `src/routes/index.js` logo após `/api/auth`, mantendo públicas apenas `GET /health` e `POST /api/auth/login`.
- **Sessão do front-end:** criada a rota autenticada `GET /api/auth/me` para validar o token ativo e devolver os dados básicos do gestor logado sem o hash da senha.
- **Conformidade com a LGPD:**
  - Resposta genérica `401` (`"E-mail ou senha inválidos."`) tanto para e-mail inexistente quanto para senha incorreta, evitando enumeração de contas.
  - Função `mascararCpf` adicionada em `src/utils/cpf.js` (`123.***.***-45`) para ocultar dígitos do CPF nas listagens (uso nas rotas da Fase 04), exibindo o número completo apenas na consulta individual.
  - Senhas, tokens e CPFs nunca são registrados nos logs do servidor.
