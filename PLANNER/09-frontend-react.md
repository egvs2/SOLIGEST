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
- [x] Criar o projeto React em uma pasta própria na raiz do repositório, separada do back-end. Usar uma ferramenta de build moderna (por exemplo, Vite).
- [x] Organizar em três pastas, como no diagrama de pacotes:
  - **pages:** uma pasta por tela, com as rotas da aplicação.
  - **components:** componentes reutilizáveis (botão, campo de formulário, tabela, modal, alerta, cartão de KPI, layout com menu).
  - **services:** cliente HTTP com Axios e um arquivo de serviço por módulo (voluntários, suprimentos, atendimentos, doações, dashboard, autenticação).
- [x] Adicionar o front-end ao Docker Compose como um novo serviço.
- [x] Guardar o endereço da API em variável de ambiente.

### 9.2 Base visual
- [x] Transformar o design system do Figma em tema: cores, tipografia, espaçamentos e componentes base.
- [x] Escolher entre uma biblioteca de componentes e componentes próprios, e manter a escolha em todo o projeto.
- [x] Layout padrão com menu lateral (Dashboard, Voluntários, Estoque, Atendimentos, Doações, Relatórios), cabeçalho com o nome do gestor e botão de sair.
- [x] Em telas pequenas, o menu lateral vira um menu recolhível (RNF-02).

### 9.3 Autenticação no front-end
- [x] Tela de login com e-mail e senha.
- [x] Guardar o token após o login e enviá-lo automaticamente em todas as requisições, por um interceptador do Axios.
- [x] Ao receber 401, limpar a sessão e voltar ao login.
- [x] Proteger as rotas internas: sem sessão, o usuário é redirecionado ao login.

### 9.4 Dashboard
- [x] Cartões com os KPIs da fase 08.
- [x] Gráficos simples para o estoque por categoria e a arrecadação do mês.
- [x] Lista dos atendimentos do dia e alerta de itens perto do vencimento.

### 9.5 VoluntariosPage (Emerson)
- [x] Tabela paginada com busca e filtros por status e área de atuação.
- [x] Botão "Novo Voluntário" que abre o formulário (passo 1 do UC-01).
- [x] Formulário com máscara de CPF e telefone e validação no próprio formulário antes de enviar.
- [x] Exibir os erros devolvidos pela API **junto ao campo** correspondente (FE-01).
- [x] CPF duplicado: destacar o campo CPF com a mensagem de cadastro existente (FA-01).
- [x] Mensagem de confirmação após salvar (passo 5).
- [x] Ações de editar e inativar ou reativar, com confirmação antes de inativar.

### 9.6 EstoqueSuprimentosPage (Fernando)
- [x] Tabela de estoque com filtros por categoria e status e uma etiqueta colorida por status.
- [x] Botão "Registrar Entrada" com o formulário do UC-02. O campo de validade fica obrigatório quando a categoria for Alimentos ou Remédios.
- [x] Seletor de status que mostra **só as transições permitidas** a partir do status atual.
- [x] Ao escolher Descartado/Inapto, pedir o motivo.
- [x] Tela de detalhe com a linha do tempo do histórico de status.
- [x] Resumo do saldo por categoria no topo da página.

### 9.7 AgendaAtendimentosPage (Fernando)
- [x] Calendário com visualização por dia, semana e mês, e filtros por voluntário e sala.
- [x] Botão "Novo Agendamento" com o formulário do UC-03. A lista de voluntários mostra só os ativos.
- [x] Ao receber conflito, mostrar um aviso claro dizendo se o problema é a sala ou o voluntário, com as sugestões de horário e de profissional devolvidas pela API (FA-01).
- [x] Clicar em um atendimento abre o detalhe, com ações para confirmar, marcar como realizado, cancelar e reagendar.
- [x] Cores diferentes no calendário para cada status.

### 9.8 Doações Financeiras
- [x] Tabela com filtros por período e forma de pagamento, mostrando o total do período.
- [x] Formulário de registro. Ao marcar "anônima", o campo do doador some.
- [x] Botão para baixar o comprovante e ação de estorno com motivo.

### 9.9 Relatórios
- [x] Tela para escolher o relatório e os filtros.
- [x] Mostrar o resultado na tela e oferecer os botões "Exportar PDF" e "Exportar CSV".

### 9.10 Qualidade da interface
- [x] Estados de carregamento, lista vazia e erro em todas as telas.
- [x] Mensagens de sucesso e erro padronizadas (toast ou alerta).
- [x] Testar o layout em celular, tablet e desktop.
- [x] Acessibilidade básica: rótulos nos campos, contraste adequado e navegação por teclado.
- [x] Colocar identificadores estáveis nos elementos principais, para facilitar os testes E2E da fase 10.

## Critério de conclusão
- [x] Todos os fluxos dos três casos de uso podem ser executados pela interface, sem usar o Postman.
- [x] Os fluxos alternativos (CPF duplicado, item descartado, conflito de horário) aparecem corretamente para o usuário.
- [x] As telas seguem o protótipo do Figma e funcionam no celular.

## Decisões

- **Build Tool e Framework:** React 18 com Vite 6 (`react-router-dom` v6 para roteamento SPA e `axios` com interceptadores JWT para comunicação com a API REST).
- **Biblioteca de Componentes e Estilização:** Componentes próprios em CSS puro (`frontend/src/index.css` e `AppLayout.css`) construídos a partir dos tokens visuais do Figma (paleta `#163626` / `#226A47` sobre `#F7F8F6`, tipografia `Inter`), combinados com `lucide-react` para iconografia. A opção por componentes próprios garantiu fidelidade visual exata ao protótipo do Figma, responsividade nativa (sidebar desktop + bottom navigation e gaveta mobile) e bundle leve sem dependências externas pesadas.
- **Biblioteca de Gráficos:** Gráficos próprios em HTML/CSS responsivo (barras proporcionais dinâmicas baseadas nos dados da API `/api/dashboard`), evitando bibliotecas externas pesadas para manter o carregamento rápido e o visual fiel aos cards do Figma.
- **Biblioteca de Calendário / Agenda:** Implementação própria de visualização de agenda e lista com filtros por voluntário, sala e status, além de detecção de conflitos (`409`) e aplicação de horários sugeridos em 1 clique.
- **Infraestrutura e Deploy:** Container Nginx (`nginx:alpine`) com build multi-stage (`frontend/Dockerfile`) orquestrado via Docker Compose na porta `5173`.
