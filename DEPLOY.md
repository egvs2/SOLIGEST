# Deploy para apresentação (Railway + Vercel)

Passo a passo para publicar o SoliGest na internet para a apresentação:

- **Railway:** API (Node, pelo `Dockerfile` da raiz) e banco MySQL.
- **Vercel:** front-end React (pasta `frontend/`).

Tempo estimado: 20 a 30 minutos. Os dois serviços fazem o deploy a partir do GitHub, então **o código precisa estar no GitHub**. Faça o merge das branches na `main` (ou use a branch que quiser publicar) antes de começar.

```
Navegador ──> Vercel (front-end) ──> Railway: API ──> Railway: MySQL
              https://...vercel.app   https://...up.railway.app   (rede interna)
```

## 1. Railway: banco e API

1. Entre em [railway.com](https://railway.com) com a conta do GitHub.
2. **New Project → Deploy from GitHub repo** e escolha o repositório `SOLIGEST`. O Railway encontra o `Dockerfile` da raiz e cria o serviço da API.
3. No mesmo projeto: **+ New → Database → MySQL**. Deixe o nome do serviço como `MySQL`, porque as variáveis abaixo usam esse nome.
4. No serviço da **API**, aba **Variables**, use **Raw Editor** e cole o bloco abaixo, trocando os valores marcados com `<...>`:

   ```
   NODE_ENV=development
   TRUST_PROXY=1
   DB_HOST=${{MySQL.MYSQLHOST}}
   DB_PORT=${{MySQL.MYSQLPORT}}
   DB_NAME=${{MySQL.MYSQLDATABASE}}
   DB_USER=${{MySQL.MYSQLUSER}}
   DB_PASSWORD=${{MySQL.MYSQLPASSWORD}}
   DB_SYNC=false
   DB_LOGGING=false
   JWT_SECRET=<valor longo e aleatório>
   JWT_EXPIRES_IN=8h
   ADMIN_NOME=Administrador
   ADMIN_EMAIL=<e-mail do gestor>
   ADMIN_SENHA=<senha forte, mínimo 8 caracteres>
   CORS_ORIGIN=http://localhost:5173
   ATENDIMENTO_ABERTURA=08:00
   ATENDIMENTO_FECHAMENTO=18:00
   ATENDIMENTO_DIAS=1,2,3,4,5
   ```

   - Para gerar o `JWT_SECRET`: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`.
   - `NODE_ENV=development` é proposital: com `production`, os dados de demonstração não são criados.
   - O `CORS_ORIGIN` é provisório. Ele é trocado pelo endereço da Vercel no passo 3.

5. Ainda na API, **Settings → Deploy → Pre-deploy Command**. **No primeiro deploy**, use:

   ```
   npm run db:migrate && npm run db:seed
   ```

   Isso cria as tabelas, o gestor e os dados de demonstração.

   > **Depois que o primeiro deploy der certo, troque o comando para só `npm run db:migrate`.** Os seeds de demonstração não podem rodar duas vezes: o segundo deploy falharia com CPF duplicado.

6. **Settings → Networking → Generate Domain.** Se pedir a porta, use a que aparece no log da API (`Servidor rodando na porta ...`). O Railway define essa porta na variável `PORT`, e a API já a usa.
7. Faça o deploy (**Deploy** ou **Redeploy**) e abra `https://<sua-api>.up.railway.app/health`. A resposta deve ser:

   ```json
   {"status":"ok","banco":"conectado"}
   ```

## 2. Vercel: front-end

1. Entre em [vercel.com](https://vercel.com) com a conta do GitHub.
2. **Add New → Project** e importe o repositório `SOLIGEST`.
3. Em **Root Directory**, escolha `frontend`. A Vercel reconhece o Vite sozinha (build `npm run build`, saída `dist`).
4. Em **Environment Variables**, adicione:

   ```
   VITE_API_URL=https://<sua-api>.up.railway.app/api
   ```

   Essa variável entra no build. **Se mudar depois, faça um novo deploy** na Vercel.

5. **Deploy.** Anote o endereço final, por exemplo `https://soligest.vercel.app`.

O arquivo `frontend/vercel.json` já faz as rotas do React funcionarem ao recarregar a página (F5 em `/dashboard`, por exemplo).

## 3. Ligar os dois

No Railway, troque o `CORS_ORIGIN` da API pelo endereço da Vercel, **sem barra no final**:

```
CORS_ORIGIN=https://soligest.vercel.app
```

O Railway faz um novo deploy sozinho. Para aceitar também o ambiente local, separe por vírgula: `https://soligest.vercel.app,http://localhost:5173`.

## 4. Conferir

- [ ] `https://<sua-api>.up.railway.app/health` responde `ok`.
- [ ] O login funciona com o `ADMIN_EMAIL` e a `ADMIN_SENHA` do Railway.
- [ ] O dashboard mostra os dados de demonstração.
- [ ] Recarregar a página em `/dashboard` ou `/atendimentos` não dá 404.
- [ ] Testado no celular.
- [ ] O Pre-deploy Command voltou a ser só `npm run db:migrate`.

## No dia da apresentação

- **Acordar a API:** no plano gratuito do Railway, os serviços dormem quando ficam parados. Abra o sistema e faça login alguns minutos antes de apresentar.
- **Atualizar as datas da demonstração** (opcional): o seed de doações e agenda usa datas relativas ao dia em que roda. Para a agenda da semana aparecer preenchida, troque o Pre-deploy Command por este, faça um **Redeploy** e depois volte para `npm run db:migrate`:

  ```
  npm run db:migrate && npx sequelize-cli db:seed:undo --seed 20261216100000-demo-doacoes-agenda.js && npx sequelize-cli db:seed --seed 20261216100000-demo-doacoes-agenda.js
  ```

## Problemas comuns

| Sintoma | Causa provável | Solução |
|---|---|---|
| O login mostra erro de rede, e o console do navegador fala em CORS | `CORS_ORIGIN` diferente do endereço da Vercel | Copie o endereço exato, com `https://` e sem barra no final |
| O login mostra erro de rede, sem mensagem de CORS | `VITE_API_URL` errado ou a API fora do ar | Confira o `/health` e o `VITE_API_URL`, depois faça um novo deploy na Vercel |
| 404 ao recarregar uma página | O `vercel.json` não foi publicado | Confirme que o Root Directory é `frontend` e que `frontend/vercel.json` está no GitHub |
| O deploy da API falha no pre-deploy com "Validation error" ou registro duplicado | Os seeds rodaram de novo | Deixe o Pre-deploy Command só com `npm run db:migrate` |
| O `/health` responde `banco: indisponivel` | Variáveis `DB_*` erradas ou serviço do MySQL com outro nome | Confira se o serviço se chama `MySQL` e as referências `${{MySQL...}}` |
| "Muitas tentativas de login" para todo mundo | `TRUST_PROXY` ausente | Defina `TRUST_PROXY=1` na API |
