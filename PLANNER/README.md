# PLANNER — SoliGest

Planejamento do desenvolvimento do SoliGest, dividido em fases. Ele se baseia no TAP, no Levantamento de Requisitos e na Especificação do Projeto (AV2), que estão em `Documentacao/`.

## Situação atual
- **Pronto (fases 01 a 10):** API completa (voluntários, doações, suprimentos, atendimentos, dashboard e relatórios), front-end React responsivo, Docker com banco, API e front-end, e testes (Jest, Playwright e Postman).
- **Fase 11 (entrega final):** revisão de segurança, README, capturas, dados e roteiro de demonstração prontos. Ficam com a equipe: documentação acadêmica, slides, ensaio, vídeo do plano B, tag de versão e Trello. Veja [11-entrega-final.md](11-entrega-final.md).

## Fases

| Fase | Arquivo | Responsável | Sprint |
|---|---|---|---|
| 01 | [Fundação do Back-End](01-fundacao-backend.md) | Emerson | 2 |
| 02 | [Modelagem das Entidades](02-modelagem-entidades.md) | Emerson e Fernando | 2 |
| 03 | [Autenticação e Segurança](03-autenticacao-seguranca.md) | Equipe | 2 |
| 04 | [UC-01 Voluntários](04-uc01-voluntarios.md) | Emerson | 2–3 |
| 05 | [UC-02 Suprimentos](05-uc02-suprimentos.md) | Fernando | 2–3 |
| 06 | [UC-03 Atendimentos Sociais](06-uc03-atendimentos.md) | Fernando | 2–3 |
| 07 | [Doações Financeiras](07-doacoes-financeiras.md) | Emerson | 3 |
| 08 | [Dashboard e Relatórios](08-dashboard-relatorios.md) | Equipe | 3 |
| 09 | [Front-End React](09-frontend-react.md) | Equipe | 3 |
| 10 | [Testes e Qualidade](10-testes-qualidade.md) | Equipe | 4 |
| 11 | [Entrega Final](11-entrega-final.md) | Equipe | 4 |

## Divisão da equipe (conforme AV2)
- **Emerson Gomes:** UC-01 (Voluntários), arquitetura geral e camada de dados.
- **Fernando Gabriel:** UC-02 (Suprimentos) e UC-03 (Atendimentos Sociais).

## Dependências entre fases
- As fases 01, 02 e 03 vêm antes de qualquer caso de uso.
- A fase 06 depende da 04, porque o agendamento precisa de voluntários ativos.
- A fase 08 depende das fases 05, 06 e 07, porque consome os dados delas.
- Cada tela da fase 09 depende da rota correspondente pronta.
- A fase 10 pode começar junto com cada caso de uso, sem esperar o fim do desenvolvimento.

## Como usar
- Marque os itens `[ ]` como `[x]` conforme forem concluídos.
- Cada fase termina com uma seção **Critério de conclusão**. A fase só é encerrada quando todos os critérios forem atendidos.
- Decisões tomadas durante o desenvolvimento devem ser registradas na seção **Decisões** da fase correspondente.
