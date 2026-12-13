# Fase 01: Fundação do Back-End

**Responsável:** Emerson (com apoio da equipe)
**Sprint:** 2 (semanas 4–6)
**Requisitos relacionados:** RNF-01, RNF-03
**Depende de:** nada

## Objetivo
Deixar a API organizada e conectada ao banco pelo ORM, pronta para receber os módulos de negócio. A AV2 define a arquitetura MVC com Express no controle e Sequelize com MySQL no modelo.

## Contexto
Hoje o servidor abre uma conexão direta com o MySQL só para testar a rota de saúde. Ainda não há ORM, carregamento de rotas nem tratamento de erros.

## Tarefas

### 1.1 Dependências
- [ ] Instalar o Sequelize (ORM previsto na AV2), mantendo o driver mysql2, que ele usa por baixo.
- [ ] Instalar a biblioteca de geração e validação de JWT.
- [ ] Instalar a biblioteca de hash de senha (bcrypt).
- [ ] Instalar a biblioteca de leitura de variáveis de ambiente, para rodar também fora do Docker.
- [ ] Instalar a CLI do Sequelize como dependência de desenvolvimento, para migrations e seeds.

### 1.2 Configuração do banco
- [ ] No arquivo de configuração do banco, criar a instância do Sequelize usando as mesmas variáveis de ambiente do Docker Compose (host, porta, nome do banco, usuário e senha).
- [ ] Definir o fuso horário de Brasília, para não haver divergência nos horários de atendimento.
- [ ] Desativar o log de SQL em produção e mantê-lo opcional em desenvolvimento.
- [ ] Remover a conexão direta do servidor e passar a testar a conexão pelo Sequelize.

### 1.3 Migrations e seeds
- [ ] Configurar a CLI do Sequelize, indicando as pastas de migrations, seeds e modelos.
- [ ] Definir a regra: em desenvolvimento pode usar sincronização automática para agilizar, mas a versão final deve criar as tabelas só por migrations.
- [ ] Criar scripts no package.json para rodar migrations, desfazer a última e rodar seeds.

### 1.4 Organização do servidor
- [ ] Separar a criação da aplicação Express da inicialização do servidor. Assim os testes da fase 10 conseguem importar a aplicação sem subir a porta.
- [ ] Criar um ponto central que registra todas as rotas com um prefixo comum (por exemplo, `/api`).
- [ ] Adicionar o middleware de CORS, que o front-end React vai precisar.

### 1.5 Padrão de repositório
- [ ] Criar a interface genérica de repositório do diagrama de classes da AV2, com as operações criar, buscar por id, listar todos e atualizar.
- [ ] Criar uma implementação base que qualquer modelo possa reaproveitar.
- [ ] Os controllers devem usar o repositório, e não acessar o modelo diretamente.

### 1.6 Tratamento de erros
- [ ] Criar um middleware central de erros, registrado depois de todas as rotas.
- [ ] Padronizar o formato da resposta de erro: código, mensagem e, quando for erro de validação, a lista de campos inválidos.
- [ ] Mapear os erros esperados: validação (400), não autenticado (401), não encontrado (404) e conflito (409).
- [ ] Erros inesperados devem responder 500 com mensagem genérica. O detalhe técnico vai só para o log do servidor (LGPD).
- [ ] Ajustar a rota de saúde, que hoje devolve a mensagem de erro do banco ao cliente.

### 1.7 Variáveis de ambiente
- [ ] Adicionar ao `.env.example` o segredo do JWT, o tempo de expiração do token, o ambiente de execução e a origem permitida do front-end.
- [ ] Garantir que o `.env` real continue no `.gitignore`.

## Critério de conclusão
- [ ] `docker compose up` sobe o banco e a aplicação sem erros.
- [ ] A rota de saúde confirma a conexão feita pelo Sequelize.
- [ ] Uma rota inexistente devolve 404 no formato padronizado.
- [ ] As migrations rodam e são desfeitas sem erro.

## Decisões
_Registrar aqui as escolhas feitas durante a fase._
