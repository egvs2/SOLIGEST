# Roteiro de demonstração (fase 11)

Roteiro da demonstração ao vivo do SoliGest. Tempo estimado: 12 a 15 minutos. Cada integrante apresenta os seus casos de uso.

## Antes da apresentação (no dia)

1. Subir o ambiente e conferir que está no ar:
   ```bash
   docker compose up -d --build
   curl http://localhost:3000/health      # deve responder {"status":"ok","banco":"conectado"}
   ```
2. Recriar os dados de demonstração para que as datas fiquem relativas ao dia da apresentação. O seed de doações e agenda calcula as datas a partir do dia em que roda.
   ```bash
   docker compose exec app npx sequelize-cli db:seed:undo --seed 20261216100000-demo-doacoes-agenda.js
   docker compose exec app npx sequelize-cli db:seed --seed 20261216100000-demo-doacoes-agenda.js
   ```
3. Trocar a senha padrão do gestor (`ADMIN_SENHA`) e o `JWT_SECRET` no `.env` do ambiente da apresentação (item 11.2).
4. Deixar abertos no navegador: http://localhost:5173 e o PDF de um relatório já baixado (plano B).
5. Ter o vídeo gravado da demonstração no computador (plano B, item 11.5).

## Roteiro

| # | Quem | Passo | O que mostrar | Resultado esperado |
|---|---|---|---|---|
| 1 | Emerson | **Login** | Errar a senha uma vez, depois entrar com a correta. | Mensagem de erro, depois o dashboard. |
| 2 | Emerson | **Dashboard** | Cartões do mês, gráfico de estoque e de arrecadação, agenda de hoje e alerta de validade. | Números coerentes com os dados de demonstração. |
| 3 | Emerson | **UC-01: cadastrar voluntário** | Cadastrar um voluntário novo com CPF válido. Mostrar o CPF e os contatos mascarados na lista. | Aviso de sucesso, e o voluntário aparece na lista. |
| 4 | Emerson | **UC-01: CPF duplicado (FA-01)** | Tentar cadastrar de novo com o mesmo CPF. | O campo CPF fica destacado com a mensagem de cadastro existente. |
| 5 | Fernando | **UC-02: entrada de suprimento** | Registrar a entrada de um lote de Alimentos com validade. | Vai para o detalhe do lote, com o status Recebido. |
| 6 | Fernando | **UC-02: triagem** | Avançar para Em triagem e depois para Disponível. Mostrar que o seletor só oferece as transições permitidas e a linha do tempo do histórico. | O saldo da categoria aumenta na tela de estoque. |
| 7 | Fernando | **UC-02: descarte** | Em outro lote, escolher Descartado/Inapto: primeiro sem motivo, depois com motivo. | Sem motivo é recusado. Com motivo, o lote sai do estoque. |
| 8 | Fernando | **UC-03: agendamento** | Na agenda da semana, criar um atendimento para um voluntário ativo. | O atendimento aparece na agenda, na cor do status. |
| 9 | Fernando | **UC-03: conflito (FA-01)** | Tentar agendar o mesmo voluntário ou a mesma sala num horário que se sobrepõe. | Aviso "Horário indisponível", dizendo se o problema é o voluntário ou a sala, com sugestões de horário. |
| 10 | Fernando | **UC-03: ciclo do atendimento** | Abrir o atendimento: confirmar e marcar como realizado. | O status muda. Um atendimento realizado não pode mais ser alterado. |
| 11 | Emerson | **Doação** | Registrar uma doação anônima (o campo de doador some). Baixar o comprovante em PDF. Estornar outra doação, com motivo. | O total do período é atualizado. A doação estornada sai do total. |
| 12 | Equipe | **Relatório** | Gerar o relatório de arrecadação ou de horas de voluntariado e exportar em PDF. | PDF baixado e aberto. A doação anônima aparece sem nome. |
| 13 | Equipe | **Celular** | Reduzir a janela (ou abrir no celular) e navegar pela barra inferior. | O layout se adapta, sem rolagem lateral. |
| 14 | Equipe | **Testes** | No terminal, `npm test` e `npm run test:e2e`. Se o tempo for curto, mostrar o relatório já gerado. | Todos passando. |

## Plano B

- Se o Docker ou o banco falharem: passar o vídeo gravado da demonstração.
- Se só a demonstração de um caso de uso falhar: mostrar as capturas em `Documentacao/capturas/` e seguir o roteiro.
- Se a rede falhar: nada depende de internet. Tudo roda localmente.
