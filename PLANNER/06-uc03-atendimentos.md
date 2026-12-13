# Fase 06: UC-03 Agendar Atendimento Social

**Responsável:** Fernando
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
- [ ] Campos obrigatórios: nome do beneficiário, tipo de atendimento, data, horário, sala e voluntário.
- [ ] Observações são opcionais.
- [ ] Não permitir agendamento no passado.
- [ ] O atendimento deve começar e terminar dentro do horário de funcionamento.
- [ ] O voluntário deve existir e estar com status **Ativo** (pré-condição do UC-03). Voluntário inativo devolve 422.

### 6.2 Verificação de choque de horário (passo 4 e FA-01)
- [ ] Calcular o início e o fim do atendimento pedido.
- [ ] Há conflito quando já existe atendimento **não cancelado** em que o início existente é anterior ao fim pedido e o fim existente é posterior ao início pedido (sobreposição de intervalos, não só o mesmo horário exato).
- [ ] Fazer essa verificação para o **voluntário** e para a **sala**, separadamente.
- [ ] Havendo conflito, responder 409 indicando se o problema foi o voluntário, a sala ou os dois, e mostrando o atendimento que conflita.
- [ ] Atendimentos encostados (um termina às 10h e o outro começa às 10h) **não** são conflito.
- [ ] Fazer a verificação e a gravação dentro de uma transação, para que dois agendamentos simultâneos não passem juntos.

### 6.3 Sugestão de alternativa (FA-01)
- [ ] A AV2 pede que o sistema sugira outro horário ou profissional.
- [ ] Na resposta de conflito, incluir os próximos horários livres do mesmo voluntário naquele dia e os voluntários ativos livres no horário pedido.

### 6.4 Gravação (passo 5)
- [ ] Gravar com status Agendado e responder 201.

### 6.5 Ciclo de vida do atendimento
- [ ] Agendado pode ir para Confirmado ou Cancelado.
- [ ] Confirmado pode ir para Realizado ou Cancelado.
- [ ] Realizado e Cancelado são estados finais.
- [ ] Atendimentos cancelados liberam o horário (não contam na verificação de choque).
- [ ] Só atendimentos Realizados contam nas horas acumuladas do voluntário (usadas na fase 08).

### 6.6 Reagendamento
- [ ] Ao alterar data, horário, sala ou voluntário, repetir toda a verificação de choque, ignorando o próprio atendimento.
- [ ] Não permitir editar atendimentos Realizados ou Cancelados.

### 6.7 Agenda
- [ ] Listar atendimentos por intervalo de datas, com filtros por voluntário, sala e status.
- [ ] Devolver os dados em um formato fácil de montar no calendário do front-end (início, fim, título e status).

## Cenários para validar no Postman
- [ ] Agendamento livre devolve 201 com status Agendado.
- [ ] Mesmo voluntário, horário sobreposto e outra sala devolvem 409 (conflito de voluntário).
- [ ] Mesma sala, horário sobreposto e outro voluntário devolvem 409 (conflito de sala).
- [ ] Horário encostado no anterior devolve 201.
- [ ] Cancelar um atendimento e agendar outro no mesmo horário devolve 201.
- [ ] Voluntário inativo devolve 422.
- [ ] Horário fora do funcionamento devolve 400.

## Critério de conclusão
- [ ] O fluxo principal e o FA-01 da AV2 funcionam, incluindo a sugestão de alternativas.
- [ ] Nenhum cenário de sobreposição passa sem ser detectado.
- [ ] A lógica de choque de horário está isolada e pronta para os testes unitários.

## Decisões
_Registrar aqui a duração padrão, o horário de funcionamento e a lista de salas definidos pela equipe._
