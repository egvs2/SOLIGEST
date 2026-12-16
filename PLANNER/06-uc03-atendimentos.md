# Fase 06: UC-03 Agendar Atendimento Social

**Responsável:** Fernando
**Status:** concluída (cenários validados por script contra a API local)
**Sprint:** 2–3
**Requisito:** RF-04 (prioridade Média)
**Depende de:** Fases 01, 02 e 03, e também da Fase 04 (precisa de voluntários ativos)

## Objetivo
Implementar o agendamento de atendimentos sociais, impedindo choque de horário para o mesmo voluntário ou para a mesma sala, conforme o UC-03 da AV2.

## Referências na AV2
- Caso de uso: seção 2.3
- Classes VCP: seção 3.2.3 (AtendimentoController com agendarAtendimento e verificarChoqueHorario, mais o atributo horarioFuncionamento)
- Comunicação: seção 3.3.3

## Rotas previstas
| Ação | Método | Resultado esperado |
|---|---|---|
| Novo agendamento | POST | 201 com status Agendado, ou 409 se houver conflito |
| Agenda por período | GET | 200 com os atendimentos do intervalo |
| Consultar atendimento | GET por id | 200 |
| Reagendar ou editar | PUT por id | 200, ou 409 se houver conflito |
| Confirmar, realizar ou cancelar | PATCH de status | 200 |
| Consultar disponibilidade | GET de disponibilidade | 200 com os horários livres |

## Regras de negócio a definir antes de codar
- **Duração padrão do atendimento:** a AV2 fala em "intervalo", mas não define a duração. Sugestão: o gestor informa a duração, com padrão de 1 hora.
- **Horário de funcionamento:** por exemplo, de segunda a sexta, das 8h às 18h. Deve ficar configurável.
- **Salas:** nesta versão, texto livre ou lista fixa definida em configuração.

## Tarefas

### 6.1 Validação
- [x] Campos obrigatórios: nome do beneficiário, tipo de atendimento, data, horário, sala e voluntário.
- [x] Observações são opcionais.
- [x] Não permitir agendamento no passado.
- [x] O atendimento deve começar e terminar dentro do horário de funcionamento.
- [x] O voluntário deve existir e estar com status **Ativo** (pré-condição do UC-03). Voluntário inativo devolve 422.

### 6.2 Verificação de choque de horário (passo 4 e FA-01)
- [x] Calcular o início e o fim do atendimento pedido.
- [x] Há conflito quando já existe atendimento **não cancelado** em que o início existente é anterior ao fim pedido e o fim existente é posterior ao início pedido (sobreposição de intervalos, não só o mesmo horário exato).
- [x] Fazer essa verificação para o **voluntário** e para a **sala**, separadamente.
- [x] Havendo conflito, responder 409 indicando se o problema foi o voluntário, a sala ou os dois, e mostrando o atendimento que conflita.
- [x] Atendimentos encostados (um termina às 10h e o outro começa às 10h) **não** são conflito.
- [x] Fazer a verificação e a gravação dentro de uma transação, para que dois agendamentos simultâneos não passem juntos.

### 6.3 Sugestão de alternativa (FA-01)
- [x] A AV2 pede que o sistema sugira outro horário ou profissional.
- [x] Na resposta de conflito, incluir os próximos horários livres do mesmo voluntário naquele dia e os voluntários ativos livres no horário pedido.

### 6.4 Gravação (passo 5)
- [x] Gravar com status Agendado e responder 201.

### 6.5 Ciclo de vida do atendimento
- [x] Agendado pode ir para Confirmado ou Cancelado.
- [x] Confirmado pode ir para Realizado ou Cancelado.
- [x] Realizado e Cancelado são estados finais.
- [x] Atendimentos cancelados liberam o horário (não contam na verificação de choque).
- [x] Só atendimentos Realizados contam nas horas acumuladas do voluntário (usadas na fase 08).

### 6.6 Reagendamento
- [x] Ao alterar data, horário, sala ou voluntário, repetir toda a verificação de choque, ignorando o próprio atendimento.
- [x] Não permitir editar atendimentos Realizados ou Cancelados.

### 6.7 Agenda
- [x] Listar atendimentos por intervalo de datas, com filtros por voluntário, sala e status.
- [x] Devolver os dados em um formato fácil de montar no calendário do front-end (início, fim, título e status).

## Cenários para validar no Postman
- [x] Agendamento livre devolve 201 com status Agendado.
- [x] Mesmo voluntário, horário sobreposto e outra sala devolvem 409 (conflito de voluntário).
- [x] Mesma sala, horário sobreposto e outro voluntário devolvem 409 (conflito de sala).
- [x] Horário encostado no anterior devolve 201.
- [x] Cancelar um atendimento e agendar outro no mesmo horário devolve 201.
- [x] Voluntário inativo devolve 422.
- [x] Horário fora do funcionamento devolve 400.

## Critério de conclusão
- [x] O fluxo principal e o FA-01 da AV2 funcionam, incluindo a sugestão de alternativas.
- [x] Nenhum cenário de sobreposição passa sem ser detectado.
- [x] A lógica de choque de horário está isolada e pronta para os testes unitários.

## Decisões
- **Rotas** (todas exigem JWT):
  - `POST /api/atendimentos`: agendar. Corpo: `nomeBeneficiario`, `tipoAtendimento`, `data` (AAAA-MM-DD), `horaInicio` (HH:MM), `duracaoMinutos` (opcional), `sala`, `voluntarioId` e `observacoes` (opcional).
  - `GET /api/atendimentos`: agenda. Filtros `dataInicio`, `dataFim`, `voluntarioId`, `sala` e `status`. Sem datas, mostra de hoje até 6 dias depois; o intervalo máximo é de 92 dias. Não é paginada, porque alimenta o calendário.
  - `GET /api/atendimentos/disponibilidade`: horários livres. Parâmetros `data`, `voluntarioId` e/ou `sala`, e `duracaoMinutos`.
  - `GET /api/atendimentos/:id`: consulta.
  - `PUT /api/atendimentos/:id`: reagendar ou editar. Substitui o registro inteiro, como o PUT de voluntários.
  - `PATCH /api/atendimentos/:id/status`: corpo `{ status }`.
- **Duração:** o gestor informa `duracaoMinutos`, de 15 a 480 minutos. O padrão é 60 minutos. O banco guarda início e fim (fase 02).
- **Horário de funcionamento:** segunda a sexta, das 08:00 às 18:00, em horário de Brasília. Pode ser mudado no `.env` (`ATENDIMENTO_ABERTURA`, `ATENDIMENTO_FECHAMENTO` e `ATENDIMENTO_DIAS`, com 0 = domingo). O atendimento precisa começar e terminar no mesmo dia, dentro desse horário.
- **Salas em texto livre**, como no diagrama da AV2. O nome é gravado sem espaços extras e comparado sem diferenciar maiúsculas nem acentos ("sala 1" e "Sala 1" são a mesma sala). É o mesmo critério da collation do MySQL.
- **Lógica de choque isolada** em `src/utils/agenda.js`, em funções puras sem acesso ao banco, prontas para os testes unitários da fase 10. Os intervalos são semiabertos [início, fim): atendimentos encostados não conflitam.
- **Concorrência:** a transação trava a linha do voluntário e lê os atendimentos da faixa de horário com FOR UPDATE (o InnoDB trava também o vão do índice da sala). Quando dois agendamentos simultâneos na mesma sala terminam em deadlock, o service repete a transação (até 3 vezes) e o segundo recebe 409. Testado com pedidos simultâneos: na mesma sala, um 201 e um 409; o mesmo voluntário em 3 salas, um 201 e dois 409.
- **Códigos HTTP:**
  - 400: dado inválido ou faltando, horário no passado, fora do funcionamento, voluntário inexistente.
  - 409: choque de horário.
  - 422: voluntário inativo, transição de status não permitida, edição de atendimento Realizado ou Cancelado, ou atendimento marcado como Realizado antes de começar.
- **Resposta de conflito (FA-01):** `erro.detalhes` traz:
  - `conflitoCom`: VOLUNTARIO, SALA ou VOLUNTARIO_E_SALA;
  - `atendimentosConflitantes`: id, horário, sala e voluntário, sem o nome do beneficiário (LGPD);
  - `sugestoes.horariosLivres`: até 5 horários do mesmo dia em que o voluntário **e** a sala estão livres, os mais próximos do horário pedido;
  - `sugestoes.voluntariosLivres`: voluntários ativos livres no horário pedido.
- **Passo das sugestões e da disponibilidade:** 30 minutos.
- **Realizado só depois do início:** um atendimento que ainda não começou não pode ser marcado como Realizado, para não inflar as horas do voluntário.
- **Reagendamento:** as regras de passado e de funcionamento só se aplicam quando a data, a hora ou a duração mudam. Assim é possível corrigir o nome do beneficiário de um atendimento que já passou. A verificação de choque roda quando muda o horário, a sala ou o voluntário, ignorando o próprio atendimento. O status atual é mantido.
- **Horas acumuladas:** `AtendimentoRepository.horasRealizadasPorVoluntario()` soma só os atendimentos Realizados, para o dashboard da fase 08.
- **Formato de calendário:** cada atendimento traz `titulo` ("tipo - beneficiário"), `inicio` e `fim` (ISO), `data`, `horaInicio` e `horaFim` (Brasília), `duracaoMinutos` e `proximosStatus`.
- **Formato de erro estendido:** o AppError e o errorHandler ganharam o campo opcional `detalhes`. Os módulos existentes não mudam.
