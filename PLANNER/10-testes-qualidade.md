# Fase 10: Testes e Qualidade

**Responsável:** Equipe (cada integrante testa os seus casos de uso)
**Sprint:** 4 (semanas 10–12), mas pode começar junto com cada caso de uso
**Requisito:** RNF-05 (testes unitários com Jest e testes E2E com Cypress)
**Depende de:** fases 04 a 09, conforme o que estiver sendo testado

## Objetivo
Garantir, com testes automatizados, que as regras de negócio e os fluxos da especificação funcionam, cumprindo o RNF-05 e as ferramentas definidas no TAP (Jest, Cypress e Postman).

## Tarefas

### 10.1 Preparação
- [ ] Instalar o Jest e a biblioteca de testes de requisições HTTP no back-end, como dependências de desenvolvimento.
- [ ] Trocar o script de testes do package.json, que hoje só gera erro, pelo comando do Jest.
- [ ] Criar um banco de testes separado (no Docker Compose ou em um perfil próprio), que é recriado a cada execução.
- [ ] Organizar os testes em uma pasta de testes, separando unitários e de integração.
- [ ] Configurar o relatório de cobertura de código.

### 10.2 Testes unitários (Jest), regras de negócio isoladas
**Voluntários (Emerson)**
- [ ] CPF válido, CPF com dígito verificador errado, CPF com sequência repetida e CPF com máscara.
- [ ] Validação de e-mail e de telefone.
- [ ] Lista de erros quando há vários campos inválidos.

**Suprimentos (Fernando)**
- [ ] Todas as transições permitidas da máquina de estados são aceitas.
- [ ] Todas as transições proibidas são recusadas (por exemplo, pular a triagem ou sair de um estado final).
- [ ] Quantidade zero, negativa e válida.
- [ ] Bloqueio de item vencido ao passar para Disponível.

**Atendimentos (Fernando)**
- [ ] Sobreposição total, parcial no início, parcial no fim e um atendimento dentro do outro: todos são conflito.
- [ ] Atendimentos encostados e em dias diferentes: não são conflito.
- [ ] Atendimento cancelado não gera conflito.
- [ ] Horário fora do funcionamento é recusado.

**Doações e relatórios**
- [ ] Doação anônima sem nome do doador.
- [ ] Cálculo de horas por voluntário só com atendimentos realizados.

### 10.3 Testes de integração (Jest contra a API e o banco de testes)
- [ ] Login correto, login incorreto e rota protegida sem token.
- [ ] UC-01: cadastro válido (201), CPF duplicado (409) e campos inválidos (400).
- [ ] UC-02: entrada válida, quantidade inválida, ciclo completo de status com histórico e descarte.
- [ ] UC-03: agendamento válido, conflito de voluntário, conflito de sala e voluntário inativo.
- [ ] Doação: registro, estorno e total do período.
- [ ] Dashboard: indicadores batem com os dados inseridos no teste.

### 10.4 Postman
- [ ] Montar uma coleção com todas as rotas, organizada por módulo.
- [ ] Usar variáveis de ambiente na coleção (endereço da API e token preenchido automaticamente após o login).
- [ ] Incluir exemplos dos fluxos alternativos de cada caso de uso.
- [ ] Exportar a coleção para o repositório.

### 10.5 Testes E2E (Cypress)
- [ ] Instalar e configurar o Cypress no projeto do front-end.
- [ ] Preparar os dados antes de cada teste (usuário gestor e dados mínimos).
- [ ] **Login:** acesso válido leva ao dashboard. Acesso inválido mostra mensagem de erro.
- [ ] **UC-01:** cadastrar voluntário e vê-lo na lista. Tentar cadastrar o mesmo CPF e ver o campo destacado.
- [ ] **UC-02:** registrar entrada, avançar o status até Disponível e conferir o saldo atualizado.
- [ ] **UC-03:** agendar um atendimento, tentar agendar outro em conflito e ver o aviso.
- [ ] **Sessão:** acessar uma página interna sem login leva de volta à tela de login.

### 10.6 Qualidade de código
- [ ] Configurar um linter e um formatador, com as mesmas regras para os dois integrantes.
- [ ] Rodar os testes antes de cada merge na branch principal.
- [ ] Opcional: configurar o GitHub Actions para rodar os testes a cada push.

## Critério de conclusão
- [ ] Todos os testes unitários e de integração passam.
- [ ] Todos os testes E2E dos três casos de uso passam.
- [ ] A cobertura das regras de negócio (validações, máquina de estados e choque de horário) está próxima de 100%.
- [ ] A coleção do Postman está no repositório.

## Decisões
_Registrar aqui a meta de cobertura e a estratégia do banco de testes._
