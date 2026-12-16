# Fase 10: Testes e Qualidade

**Responsável:** Equipe (cada integrante testa os seus casos de uso)
**Sprint:** 4 (semanas 10–12), mas pode começar junto com cada caso de uso
**Requisito:** RNF-05 (testes unitários com Jest e testes E2E com Cypress)
**Depende de:** fases 04 a 09, conforme o que estiver sendo testado

## Objetivo
Garantir, com testes automatizados, que as regras de negócio e os fluxos da especificação funcionam, cumprindo o RNF-05 e as ferramentas definidas no TAP (Jest, Cypress e Postman).

## Tarefas

### 10.1 Preparação
- [x] Instalar o Jest e a biblioteca de testes de requisições HTTP no back-end, como dependências de desenvolvimento.
- [x] Trocar o script de testes do package.json, que hoje só gera erro, pelo comando do Jest.
- [x] Criar um banco de testes separado (no Docker Compose ou em um perfil próprio), que é recriado a cada execução.
- [x] Organizar os testes em uma pasta de testes, separando unitários e de integração.
- [x] Configurar o relatório de cobertura de código.

### 10.2 Testes unitários (Jest), regras de negócio isoladas
**Voluntários (Emerson)**
- [x] CPF válido, CPF com dígito verificador errado, CPF com sequência repetida e CPF com máscara.
- [x] Validação de e-mail e de telefone.
- [x] Lista de erros quando há vários campos inválidos.

**Suprimentos (Fernando)**
- [x] Todas as transições permitidas da máquina de estados são aceitas.
- [x] Todas as transições proibidas são recusadas (por exemplo, pular a triagem ou sair de um estado final).
- [x] Quantidade zero, negativa e válida.
- [x] Bloqueio de item vencido ao passar para Disponível.

**Atendimentos (Fernando)**
- [x] Sobreposição total, parcial no início, parcial no fim e um atendimento dentro do outro: todos são conflito.
- [x] Atendimentos encostados e em dias diferentes: não são conflito.
- [x] Atendimento cancelado não gera conflito.
- [x] Horário fora do funcionamento é recusado.

**Doações e relatórios**
- [x] Doação anônima sem nome do doador.
- [x] Cálculo de horas por voluntário só com atendimentos realizados.

### 10.3 Testes de integração (Jest contra a API e o banco de testes)
- [x] Login correto, login incorreto e rota protegida sem token.
- [x] UC-01: cadastro válido (201), CPF duplicado (409) e campos inválidos (400).
- [x] UC-02: entrada válida, quantidade inválida, ciclo completo de status com histórico e descarte.
- [x] UC-03: agendamento válido, conflito de voluntário, conflito de sala e voluntário inativo.
- [x] Doação: registro, estorno e total do período.
- [x] Dashboard: indicadores batem com os dados inseridos no teste.

### 10.4 Postman
- [x] Montar uma coleção com todas as rotas, organizada por módulo.
- [x] Usar variáveis de ambiente na coleção (endereço da API e token preenchido automaticamente após o login).
- [x] Incluir exemplos dos fluxos alternativos de cada caso de uso.
- [x] Exportar a coleção para o repositório.

### 10.5 Testes E2E (Playwright, no lugar do Cypress)
- [x] Instalar e configurar o Playwright no projeto do front-end.
- [x] Preparar os dados antes de cada teste (usuário gestor e dados mínimos).
- [x] **Login:** acesso válido leva ao dashboard. Acesso inválido mostra mensagem de erro.
- [x] **UC-01:** cadastrar voluntário e vê-lo na lista. Tentar cadastrar o mesmo CPF e ver o campo destacado.
- [x] **UC-02:** registrar entrada, avançar o status até Disponível e conferir o saldo atualizado.
- [x] **UC-03:** agendar um atendimento, tentar agendar outro em conflito e ver o aviso.
- [x] **Sessão:** acessar uma página interna sem login leva de volta à tela de login.

### 10.6 Qualidade de código
- [x] Configurar um linter e um formatador, com as mesmas regras para os dois integrantes.
- [ ] Rodar os testes antes de cada merge na branch principal.
- [ ] Opcional: configurar o GitHub Actions para rodar os testes a cada push.

## Critério de conclusão
- [x] Todos os testes unitários e de integração passam.
- [x] Todos os testes E2E dos três casos de uso passam.
- [x] A cobertura das regras de negócio (validações, máquina de estados e choque de horário) está próxima de 100%.
- [x] A coleção do Postman está no repositório.

## Decisões
- **Ferramenta E2E: Playwright no lugar do Cypress** (escolha da equipe na fase 10). O RNF-05 e o TAP citam Cypress e precisam ser atualizados para refletir a troca.
- **Banco de testes:** banco separado `soligest_test` no mesmo MySQL do Docker. O Jest recria o banco do zero a cada execução (migrations e o gestor de testes, sem os dados de demonstração). O Playwright sobe a sua própria API (porta 3001) apontada para esse banco e o front em modo dev (porta 5174), e apaga as tabelas de negócio antes de cada teste. Os dados de desenvolvimento não são tocados.
- **Meta de cobertura:** próximo de 100% nas regras de negócio, sem meta para o projeto inteiro. Na entrega da fase: `agenda.js` (choque de horário e máquina de estados do atendimento) com 100% das linhas, `atendimentoValidator` com 100%, `voluntarioValidator` com 94,7%, `doacaoValidator` com 90,2% e `suprimentoValidator` com 88,4%. O total do projeto fica em torno de 75% das linhas. O ponto mais fraco é `relatorioValidator` (59%).
- **Postman:** a coleção (`tests/postman/`) gera um CPF e as datas a cada execução, então pode ser rodada várias vezes seguidas. Ela foi validada com o Newman contra a API de testes: 38 requests e 45 asserções.
- **Qualidade de código:** ESLint (flat config) e Prettier no back-end e nos testes, mais um `.editorconfig`. O `npm run format` não foi aplicado ao código existente, para não misturar uma reformatação geral com esta fase: a equipe decide quando rodar.
