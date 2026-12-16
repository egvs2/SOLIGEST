# Fase 11: Entrega Final

**Responsável:** Equipe
**Sprint:** 4 (semanas 10–12)
**Requisitos:** todos
**Depende de:** todas as fases anteriores

## Objetivo
Revisar, documentar e apresentar o sistema, conferindo se tudo o que foi prometido no TAP, no Levantamento de Requisitos e na AV2 foi entregue.

## Tarefas

### 11.1 Rastreabilidade
Conferir se cada requisito tem implementação, tela e teste.

| Requisito | Back-end | Tela | Teste |
|---|---|---|---|
| RF-01 Voluntários | [x] | [x] | [x] unitário, integração e E2E |
| RF-02 Doações Financeiras | [x] | [x] | [x] unitário e integração |
| RF-03 Suprimentos | [x] | [x] | [x] unitário, integração e E2E |
| RF-04 Atendimentos | [x] | [x] | [x] unitário, integração e E2E |
| RF-05 Relatórios | [x] | [x] | [x] integração (horas por voluntário e PDF) |
| RF-06 Dashboard | [x] | [x] | [x] integração |
| RNF-01 Plataforma Web | [x] | [x] | — |
| RNF-02 Usabilidade e responsividade | — | [x] | [x] E2E em tamanho de celular |
| RNF-03 Banco relacional | [x] | — | [x] integração contra MySQL |
| RNF-04 Segurança e LGPD | [x] | [x] | [x] integração e revisão da fase 11 |
| RNF-05 Testes | — | — | [x] Jest e Playwright (no lugar do Cypress) |

### 11.2 Revisão de segurança e LGPD
- [x] Nenhum segredo (senha, chave do JWT) no repositório.
- [x] Nenhuma resposta da API expõe hash de senha ou detalhes internos de erro.
- [x] CPF mascarado nas listagens e doador anônimo protegido em todas as telas e relatórios.
- [x] Todas as rotas de negócio exigem autenticação.
- [ ] Senhas padrão de desenvolvimento trocadas no ambiente de apresentação.

### 11.3 Revisão de qualidade
- [x] Todos os testes passando.
- [x] Sem avisos no console do navegador nem erros no log do servidor durante o uso normal.
- [ ] Teste manual completo de cada caso de uso, incluindo os fluxos alternativos.
- [ ] Teste no celular.

### 11.4 Documentação
- [x] Atualizar o README da raiz com:
  - descrição do projeto e integrantes;
  - tecnologias usadas;
  - como rodar com Docker, passo a passo;
  - variáveis de ambiente necessárias;
  - como rodar migrations, seeds e testes;
  - credenciais do gestor de demonstração;
  - lista resumida das rotas da API.
- [ ] Atualizar a documentação acadêmica (AV2) se a implementação tiver mudado algo, como a tabela de histórico de status, novos status de atendimento ou a criação do módulo de doações financeiras.
- [x] Incluir capturas de tela das principais telas.

### 11.5 Preparação da apresentação
- [x] Popular o banco com dados de demonstração realistas.
- [x] Montar um roteiro de demonstração ([roteiro-demonstracao.md](roteiro-demonstracao.md)): login, dashboard, cadastro de voluntário (com CPF duplicado), entrada e triagem de suprimento (com descarte), agendamento (com conflito), doação, relatório exportado em PDF.
- [ ] Preparar os slides: problema, objetivos, arquitetura, casos de uso, demonstração e testes.
- [ ] Ensaiar a apresentação e dividir as falas: cada integrante apresenta os seus casos de uso.
- [ ] Ter um plano B (vídeo gravado da demonstração) caso o ambiente falhe.

### 11.6 Fechamento
- [ ] Criar uma tag de versão final no GitHub.
- [ ] Fechar ou atualizar as tarefas no Trello.
- [ ] Marcar como concluídas todas as fases deste PLANNER.

## Critério de conclusão
- [x] A tabela de rastreabilidade está toda marcada.
- [x] O projeto sobe do zero seguindo só o README.
- [ ] A apresentação foi ensaiada e o plano B está pronto.

## Decisões
**Mudanças em relação à especificação original** (para a atualização da documentação acadêmica, item 11.4):
- **Testes E2E com Playwright** no lugar do Cypress. O RNF-05, o TAP e a AV2 citam Cypress.
- **Módulo de doações financeiras** com estorno no lugar de exclusão, doação anônima sem nome gravado e comprovante em PDF.
- **Tabela de histórico de status dos suprimentos** (`historico_status_suprimentos`), com cada mudança de etapa, quem fez e a observação. O descarte exige motivo.
- **Status de atendimento:** Agendado, Confirmado, Realizado e Cancelado. Realizado e Cancelado são finais. O cancelado libera o horário.
- **Choque de horário** verificado por voluntário e por sala, com sugestão de horários livres e de outros voluntários.
- **Equipe:** o TAP e o levantamento de requisitos citam só o Emerson, e o TAP diz que o projeto é individual. Isso diverge da divisão da AV2 e do PLANNER (Emerson e Fernando).

**Revisão de segurança e LGPD (11.2), feita contra a API em execução:**
- As 27 rotas de negócio respondem 401 sem token.
- Login e `/auth/me` não devolvem senha nem hash.
- A listagem de voluntários devolve o CPF mascarado.
- O nome do doador anônimo não é gravado. Também não aparece na lista, no detalhe, no comprovante, no relatório (JSON e CSV) nem no dashboard.
- JSON mal formado e ids inexistentes devolvem erro padronizado, sem stack trace.
- Helmet ativo, sem o cabeçalho `X-Powered-By`.
- Nenhum segredo versionado: só o `.env.example`, com valores de exemplo.
- O aviso de importação obsoleta do `express-rate-limit` no log do servidor foi corrigido.

**Qualidade (11.3):**
- Jest: 108 testes. E2E: 8 testes, incluindo o de celular.
- Console do navegador sem erros nem avisos no uso normal.
- Sem rolagem horizontal em 390, 768, 1024 e 1440 px de largura.
- O teste manual completo de cada caso de uso foi feito na fase 09, pelo navegador.

**Projeto do zero (11.4):** testado com uma cópia limpa do repositório e um banco novo, seguindo só o README: `cp .env.example .env`, `docker compose up -d --build`, migrations, seeds, login e agenda pelo navegador.

**Dados de demonstração (11.5):** novo seed `20261216100000-demo-doacoes-agenda.js` com 10 doações (identificadas, anônimas e um estorno) e 9 atendimentos com datas relativas ao dia em que o seed roda. Os horários evitam os do seed anterior, para não criar choque de horário. Os nomes de demonstração levam a marca "(demo)", que o desfazer usa para apagar só esses registros.

**Fica com a equipe:** trocar as senhas padrão no ambiente da apresentação, o teste em um celular de verdade, a atualização da documentação acadêmica (TAP, levantamento e AV2), os slides, o ensaio, o vídeo do plano B, a tag de versão, o Trello e o pendente da fase 01 (o `authController` ainda acessa o modelo `GestorONG` direto, sem repositório).
