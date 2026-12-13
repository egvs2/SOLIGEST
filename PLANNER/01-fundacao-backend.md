# Fase 01: Fundação do Back-End

**Responsável:** Gabriel
**Requisitos relacionados:** RNF-01, RNF-03
**Depende de:** nada

## Objetivo
Deixar a API organizada e conectada ao banco pelo ORM, pronta para receber os módulos de negócio. A AV2 define a arquitetura MVC com Express no controle e Sequelize com MySQL no modelo.

## Contexto
**Fase concluída.** Todos os critérios de conclusão foram validados com o Docker, inclusive subindo o banco do zero.

## Tarefas

### 1.1 Dependências
- [x] Instalar o Sequelize (ORM previsto na AV2), mantendo o driver mysql2, que ele usa por baixo.
- [x] Instalar a biblioteca de geração e validação de JWT.
- [x] Instalar a biblioteca de hash de senha (bcrypt). Usado o bcryptjs; ver Decisões.
- [x] Instalar a biblioteca de leitura de variáveis de ambiente, para rodar também fora do Docker.
- [x] Instalar a CLI do Sequelize como dependência de desenvolvimento, para migrations e seeds.

### 1.2 Configuração do banco
- [x] No arquivo de configuração do banco, criar a instância do Sequelize usando as mesmas variáveis de ambiente do Docker Compose (host, porta, nome do banco, usuário e senha).
- [x] Definir o fuso horário de Brasília, para não haver divergência nos horários de atendimento.
- [x] Desativar o log de SQL em produção e mantê-lo opcional em desenvolvimento.
- [x] Remover a conexão direta do servidor e passar a testar a conexão pelo Sequelize.

### 1.3 Migrations e seeds
- [x] Configurar a CLI do Sequelize, indicando as pastas de migrations, seeds e modelos.
- [x] Definir a regra: em desenvolvimento pode usar sincronização automática para agilizar, mas a versão final deve criar as tabelas só por migrations.
- [x] Criar scripts no package.json para rodar migrations, desfazer a última e rodar seeds.

### 1.4 Organização do servidor
- [x] Separar a criação da aplicação Express da inicialização do servidor. Assim os testes da fase 10 conseguem importar a aplicação sem subir a porta.
- [x] Criar um ponto central que registra todas as rotas com um prefixo comum (por exemplo, `/api`).
- [x] Adicionar o middleware de CORS, que o front-end React vai precisar.

### 1.5 Padrão de repositório
- [x] Criar a interface genérica de repositório do diagrama de classes da AV2, com as operações criar, buscar por id, listar todos e atualizar.
- [x] Criar uma implementação base que qualquer modelo possa reaproveitar.
- [ ] Os controllers devem usar o repositório, e não acessar o modelo diretamente. _(regra a aplicar a partir da fase 04)_

### 1.6 Tratamento de erros
- [x] Criar um middleware central de erros, registrado depois de todas as rotas.
- [x] Padronizar o formato da resposta de erro: código, mensagem e, quando for erro de validação, a lista de campos inválidos.
- [x] Mapear os erros esperados: validação (400), não autenticado (401), não encontrado (404) e conflito (409).
- [x] Erros inesperados devem responder 500 com mensagem genérica. O detalhe técnico vai só para o log do servidor (LGPD).
- [x] Ajustar a rota de saúde, que hoje devolve a mensagem de erro do banco ao cliente.

### 1.7 Variáveis de ambiente
- [x] Adicionar ao `.env.example` o segredo do JWT, o tempo de expiração do token, o ambiente de execução e a origem permitida do front-end.
- [x] Garantir que o `.env` real continue no `.gitignore`.

## Critério de conclusão
- [x] `docker compose up` sobe o banco e a aplicação sem erros.
- [x] A rota de saúde confirma a conexão feita pelo Sequelize.
- [x] Uma rota inexistente devolve 404 no formato padronizado.
- [x] As migrations rodam e são desfeitas sem erro. _(validado com uma migration de teste temporária; as migrations reais chegam na fase 02)_

## Decisões
- **bcryptjs no lugar do bcrypt:** o bcrypt precisa compilar código nativo (bloqueado pelo npm e problemático na imagem Alpine do Docker). O bcryptjs é JavaScript puro e tem a mesma API.
- **Fuso horário:** -03:00 (Brasília), definido na configuração do Sequelize.
- **Nomes de colunas em snake_case** (ex.: created_at, voluntario_id), definido de forma global no Sequelize.
- **Sincronização automática** só com NODE_ENV=development e DB_SYNC=true. Por padrão fica desligada e as tabelas são criadas por migrations.
- **Prefixo das rotas:** /api. A rota de saúde fica fora do prefixo, em /health.
- **Rota de saúde:** responde 503 com mensagem genérica quando o banco está fora. O detalhe vai só para o log.
- **Formato de erro:** um objeto erro com os campos codigo, mensagem e, quando houver, campos (lista com campo e mensagem).
- **Erros de negócio** usam a classe AppError: 400 validação, 401 não autenticado, 404 não encontrado, 409 conflito e 422 regra de negócio.
- **Limite do corpo das requisições:** 100 kB.
- **Pastas novas:** src/repositories (IRepository e BaseRepository), src/utils (AppError) e src/database (migrations e seeders).
- **Corrida na primeira inicialização do MySQL:** o healthcheck usava "localhost" (socket) e marcava o banco como pronto enquanto o MySQL ainda rodava o servidor temporário de inicialização, sem rede. A aplicação recebia ECONNREFUSED. Correções: o healthcheck passou a testar por TCP (127.0.0.1) e o servidor tenta conectar até 5 vezes, com intervalo de 3 segundos.
- **Rodar migrations fora do container:** usar DB_HOST=localhost no terminal, porque o .env aponta para "db", nome que só existe dentro da rede do Docker. Exemplo no Git Bash: DB_HOST=localhost npm run db:migrate.
