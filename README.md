# SoliGest — Sistema de Gestão Solidária

---
## Como Executar o Projeto

Você pode rodar o projeto utilizando **Docker** (recomendado, pois já configura o ambiente automaticamente) ou diretamente na sua máquina com **Node.js**.

### Pré-requisitos
- [Git](https://git-scm.com/) instalado.
- **Para rodar com Docker:** [Docker](https://www.docker.com/) e Docker Compose instalados.
- **Para rodar localmente:** [Node.js](https://nodejs.org/) (versão 18 ou superior) e uma instância do [MySQL](https://www.mysql.com/) em execução.

---

### 1. Clonar o repositório

```bash
git clone [https://github.com/SEU-USUARIO/SEU-REPOSITORIO.git](https://github.com/SEU-USUARIO/SEU-REPOSITORIO.git)
cd SEU-REPOSITORIO
```
### 2. Iniciar com Docker

2.1 Na raiz do projeto, execute o comando abaixo para construir a imagem e subir os contêineres:

```bash
docker compose up -d --build
```
• Se já tem tudo instalado e só vai abrir a aplicação:

```bash
docker compose up -d
```

• Para acompanhar os logs da aplicação.
```bash
docker compose logs -f
```
• Para encerrar os containers.

```bash
docker compose down
```

### 3. Iniciar localmente (Sem Docker)

3.1 Instale as dependências do projeto:

```bash
npm install
```

3.2 Inicie o servidor:

```bash
npm start
```
Após iniciar por qualquer um dos métodos, a aplicação estará disponível em http://localhost:3000 (ajuste a porta caso tenha configurado outra no server.js ou compose.yaml).

### 4. Testes

Os testes usam um banco separado (`soligest_test`) no MySQL do Docker. Os dados de desenvolvimento não são tocados. O banco precisa estar rodando (`docker compose up -d db`) e o `.env` precisa ter `DB_ROOT_PASSWORD`.

```bash
npm test                 # unitários e de integração (Jest + Supertest)
npm run test:coverage    # com relatório de cobertura (pasta coverage/)
npm run test:e2e         # end to end no navegador (Playwright): sobe a API na 3001 e o front na 5174 sozinho
npm run lint             # ESLint
```

Na primeira vez, instale o navegador do Playwright: `cd frontend && npx playwright install chromium`.

A coleção do Postman fica em `tests/postman/SoliGest.postman_collection.json`. Depois de importar, ajuste as variáveis `baseUrl`, `email` e `senha`. O login grava o token sozinho.

## Sobre o Projeto

O **SoliGest** é uma aplicação Web desenvolvida como parte da disciplina de **Projeto Integrador** no curso de Bacharelado em Sistemas de Informação do **Instituto Federal de Alagoas (IFAL) - Campus Maceió**.

O objetivo central da plataforma é centralizar e otimizar os processos de gestão em organizações do terceiro setor (ONGs), substituindo controles manuais e planilhas descentralizadas por um sistema seguro, rastreável e eficiente.

### Problemas Resolvidos
- Dependência de controles manuais e planilhas descentralizadas.
- Riscos de perda de dados e falta de transparência com doadores.
- Dificuldade na organização e centralização de voluntários, doações e atendimentos sociais.

---

## Funcionalidades Principais

- **Gestão de Voluntários:** Cadastro, organização e acompanhamento de voluntários da instituição.
- **Doações Financeiras:** Registro e controle de entrada de recursos.
- **Doações de Suprimentos:** Triagem e controle de estoque de doações físicas.
- **Atendimentos Sociais:** Agendamento e histórico de atendimentos aos beneficiários.
- **Relatórios Gerenciais:** Emissão de relatórios para suporte à tomada de decisões estratégicas.

---

## Tecnologias Utilizadas

### **Front-End**
- **React.js:** Criação de interfaces reativas, dinâmicas e compon.

### **Back-End & Banco de Dados**
- **Node.js:** Construção de API RESTful escalável e de alto desempenho.
- **MySQL:** Banco de dados relacional para armazenamento estruturado.

### **Ferramentas de Suporte**
- **Figma:** Prototipação de wireframes e Design System.
- **Git & GitHub:** Versionamento e governança do código-fonte.
- **VS Code:** Ambiente principal de desenvolvimento.
- **LaTeX:** Elaboração e padronização da documentação do projeto.

---

## Arquitetura do Sistema

O SoliGest adota uma arquitetura descentralizada em camadas:
1. **Camada de Apresentação (Front-End):** Desenvolvida em React.js, focando em usabilidade e design responsivo.
2. **Camada de Aplicação (Back-End):** Desenvolvida em Node.js, contendo regras de negócio e rotas de API.
3. **Camada de Dados (SGBD):** Banco MySQL relacional focado na integridade e rastreabilidade das informações.
4. **Segurança & LGPD:** Aplicação de mecanismos de proteção, controle de acesso e criptografia de senhas.

---