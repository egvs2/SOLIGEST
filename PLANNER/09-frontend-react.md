# Fase 09: Front-End em React.js

**Responsáveis:** Equipe (cada integrante faz as telas dos seus casos de uso)
**Sprint:** 3 (semanas 7–9)
**Requisitos:** RNF-01, RNF-02 e a interface de todos os RFs
**Depende de:** rotas prontas das fases 03 a 08 (cada tela depende da sua rota)
**Referência visual:** protótipo e wireframe do Figma citados no TAP

## Objetivo
Construir a camada de apresentação (View do MVC) em React.js, componentizada e responsiva, consumindo a API REST, conforme o diagrama de pacotes da AV2 (seção 4.2).

## Tarefas

### 9.1 Estrutura do projeto
- [ ] Criar o projeto React em uma pasta própria na raiz do repositório, separada do back-end. Usar uma ferramenta de build moderna (por exemplo, Vite).
- [ ] Organizar em três pastas, como no diagrama de pacotes:
  - **pages:** uma pasta por tela, com as rotas da aplicação.
  - **components:** componentes reutilizáveis (botão, campo de formulário, tabela, modal, alerta, cartão de KPI, layout com menu).
  - **services:** cliente HTTP com Axios e um arquivo de serviço por módulo (voluntários, suprimentos, atendimentos, doações, dashboard, autenticação).
- [ ] Adicionar o front-end ao Docker Compose como um novo serviço.
- [ ] Guardar o endereço da API em variável de ambiente.

### 9.2 Base visual
- [ ] Transformar o design system do Figma em tema: cores, tipografia, espaçamentos e componentes base.
- [ ] Escolher entre uma biblioteca de componentes e componentes próprios, e manter a escolha em todo o projeto.
- [ ] Layout padrão com menu lateral (Dashboard, Voluntários, Estoque, Atendimentos, Doações, Relatórios), cabeçalho com o nome do gestor e botão de sair.
- [ ] Em telas pequenas, o menu lateral vira um menu recolhível (RNF-02).

### 9.3 Autenticação no front-end
- [ ] Tela de login com e-mail e senha.
- [ ] Guardar o token após o login e enviá-lo automaticamente em todas as requisições, por um interceptador do Axios.
- [ ] Ao receber 401, limpar a sessão e voltar ao login.
- [ ] Proteger as rotas internas: sem sessão, o usuário é redirecionado ao login.

### 9.4 Dashboard
- [ ] Cartões com os KPIs da fase 08.
- [ ] Gráficos simples para o estoque por categoria e a arrecadação do mês.
- [ ] Lista dos atendimentos do dia e alerta de itens perto do vencimento.

### 9.5 VoluntariosPage (Emerson)
- [ ] Tabela paginada com busca e filtros por status e área de atuação.
- [ ] Botão "Novo Voluntário" que abre o formulário (passo 1 do UC-01).
- [ ] Formulário com máscara de CPF e telefone e validação no próprio formulário antes de enviar.
- [ ] Exibir os erros devolvidos pela API **junto ao campo** correspondente (FE-01).
- [ ] CPF duplicado: destacar o campo CPF com a mensagem de cadastro existente (FA-01).
- [ ] Mensagem de confirmação após salvar (passo 5).
- [ ] Ações de editar e inativar ou reativar, com confirmação antes de inativar.

### 9.6 EstoqueSuprimentosPage (Fernando)
- [ ] Tabela de estoque com filtros por categoria e status e uma etiqueta colorida por status.
- [ ] Botão "Registrar Entrada" com o formulário do UC-02. O campo de validade fica obrigatório quando a categoria for Alimentos ou Remédios.
- [ ] Seletor de status que mostra **só as transições permitidas** a partir do status atual.
- [ ] Ao escolher Descartado/Inapto, pedir o motivo.
- [ ] Tela de detalhe com a linha do tempo do histórico de status.
- [ ] Resumo do saldo por categoria no topo da página.

### 9.7 AgendaAtendimentosPage (Fernando)
- [ ] Calendário com visualização por dia, semana e mês, e filtros por voluntário e sala.
- [ ] Botão "Novo Agendamento" com o formulário do UC-03. A lista de voluntários mostra só os ativos.
- [ ] Ao receber conflito, mostrar um aviso claro dizendo se o problema é a sala ou o voluntário, com as sugestões de horário e de profissional devolvidas pela API (FA-01).
- [ ] Clicar em um atendimento abre o detalhe, com ações para confirmar, marcar como realizado, cancelar e reagendar.
- [ ] Cores diferentes no calendário para cada status.

### 9.8 Doações Financeiras
- [ ] Tabela com filtros por período e forma de pagamento, mostrando o total do período.
- [ ] Formulário de registro. Ao marcar "anônima", o campo do doador some.
- [ ] Botão para baixar o comprovante e ação de estorno com motivo.

### 9.9 Relatórios
- [ ] Tela para escolher o relatório e os filtros.
- [ ] Mostrar o resultado na tela e oferecer os botões "Exportar PDF" e "Exportar CSV".

### 9.10 Qualidade da interface
- [ ] Estados de carregamento, lista vazia e erro em todas as telas.
- [ ] Mensagens de sucesso e erro padronizadas (toast ou alerta).
- [ ] Testar o layout em celular, tablet e desktop.
- [ ] Acessibilidade básica: rótulos nos campos, contraste adequado e navegação por teclado.
- [ ] Colocar identificadores estáveis nos elementos principais, para facilitar os testes E2E da fase 10.

## Critério de conclusão
- [ ] Todos os fluxos dos três casos de uso podem ser executados pela interface, sem usar o Postman.
- [ ] Os fluxos alternativos (CPF duplicado, item descartado, conflito de horário) aparecem corretamente para o usuário.
- [ ] As telas seguem o protótipo do Figma e funcionam no celular.

## Decisões
_Registrar aqui a biblioteca de componentes, a de calendário e a de gráficos escolhidas._
