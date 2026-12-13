# Fase 05: UC-02 Registrar e Triar Doações de Suprimentos

**Responsável:** Fernando
**Sprint:** 2–3
**Requisito:** RF-03 (prioridade Alta)
**Depende de:** Fases 01, 02 e 03

## Objetivo
Implementar a entrada, a triagem e a destinação de suprimentos doados, com ciclo de vida controlado por status e rastreabilidade de cada mudança, conforme o UC-02 e o diagrama de atividades da AV2.

## Referências na AV2
- Caso de uso: seção 2.2
- Diagrama de atividades: seção 3.1
- Classes VCP: seção 3.2.2 (SuprimentoController com registrarEntrada, atualizarStatusTriagem e validarValidadeEQuantidade)
- Sequência: seção 3.3.2

## Rotas previstas
| Ação | Método | Resultado esperado |
|---|---|---|
| Registrar entrada | POST | 201 com status Recebido |
| Listar suprimentos | GET | 200 com a lista paginada e filtrada |
| Consultar um suprimento | GET por id | 200 com o histórico de status |
| Alterar status | PATCH de status | 200, ou 422 se a transição não for permitida |
| Saldo do estoque | GET de saldo | 200 com os totais por categoria |

## Ciclo de vida (máquina de estados)

| Status atual | Pode ir para |
|---|---|
| Recebido | Em Triagem |
| Em Triagem | Disponível ou Descartado/Inapto |
| Disponível | Entregue |
| Entregue | nenhum (estado final) |
| Descartado/Inapto | nenhum (estado final) |

As transições permitidas ficam em uma estrutura de configuração única (o "transicoesPermitidas" da AV2). O controller consulta essa estrutura em vez de espalhar condições pelo código.

## Tarefas

### 5.1 Registro de entrada (passos 1 a 4)
- [ ] Campos obrigatórios: categoria, descrição, quantidade, estado de conservação, data de recebimento e localização no estoque.
- [ ] Campos opcionais: data de validade e nome do doador.
- [ ] Quantidade menor ou igual a zero devolve 400 pedindo correção (FE-01).
- [ ] Categoria fora da lista devolve 400.
- [ ] Data de recebimento não pode ser futura.
- [ ] Na categoria Alimentos e Remédios, exigir data de validade.
- [ ] Gravar sempre com status Recebido, ignorando qualquer status enviado pelo cliente.
- [ ] Criar o primeiro registro no histórico (sem status anterior, com status novo Recebido).

### 5.2 Triagem e mudança de status (passos 5 e 6)
- [ ] Receber o novo status e, opcionalmente, uma observação.
- [ ] Consultar a máquina de estados. Transição não permitida devolve 422, informando quais transições são válidas a partir do status atual.
- [ ] Ao passar para Disponível, conferir se a validade não venceu. Se venceu, bloquear e orientar o descarte.
- [ ] Gravar a mudança de status e o registro de histórico **na mesma transação**: ou os dois são salvos, ou nenhum.
- [ ] Registrar no histórico o gestor que fez a alteração (vindo do token).

### 5.3 Descarte (FA-01)
- [ ] Permitir passar de Em Triagem para Descartado/Inapto.
- [ ] Exigir uma observação com o motivo (vencido ou avariado).
- [ ] O item descartado deixa de contar no estoque disponível, mas continua no banco para fins de histórico.

### 5.4 Saldo do estoque
- [ ] Somar a quantidade apenas dos itens com status Disponível.
- [ ] Agrupar por categoria.
- [ ] Informar à parte quantos itens estão aguardando triagem (Recebido e Em Triagem).
- [ ] Esse saldo será reutilizado pelo dashboard (fase 08).

### 5.5 Listagem
- [ ] Filtros por categoria, status e localização no estoque.
- [ ] Filtro de itens que vencem nos próximos N dias, para priorizar a distribuição.
- [ ] Ordenação por data de recebimento ou por validade.
- [ ] A consulta individual traz o histórico completo de status, em ordem cronológica.

## Cenários para validar no Postman
- [ ] Entrada válida devolve 201 com status Recebido e um registro de histórico.
- [ ] Quantidade zero ou negativa devolve 400.
- [ ] Recebido para Disponível (pulando a triagem) devolve 422.
- [ ] Recebido, Em Triagem, Disponível e Entregue em sequência: todas as transições funcionam e o histórico tem 4 registros.
- [ ] Em Triagem para Descartado/Inapto sem motivo devolve 400. Com motivo, devolve 200.
- [ ] O saldo do estoque não conta itens descartados nem entregues.

## Critério de conclusão
- [ ] O diagrama de atividades da AV2 pode ser percorrido inteiro pela API, nos dois caminhos (apto e inapto).
- [ ] Toda mudança de status gera histórico com autor e data.
- [ ] O saldo do estoque está correto em todos os cenários acima.

## Decisões
_Registrar aqui as escolhas feitas durante a fase (por exemplo, o código HTTP de transição inválida ou o prazo padrão do alerta de vencimento)._
