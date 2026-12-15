# Fase 05: UC-02 Registrar e Triar Doações de Suprimentos

**Responsável:** Fernando
**Status:** concluída (cenários validados por script contra a API local)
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
- [x] Campos obrigatórios: categoria, descrição, quantidade, estado de conservação, data de recebimento e localização no estoque.
- [x] Campos opcionais: data de validade e nome do doador.
- [x] Quantidade menor ou igual a zero devolve 400 pedindo correção (FE-01).
- [x] Categoria fora da lista devolve 400.
- [x] Data de recebimento não pode ser futura.
- [x] Na categoria Alimentos e Remédios, exigir data de validade.
- [x] Gravar sempre com status Recebido, ignorando qualquer status enviado pelo cliente.
- [x] Criar o primeiro registro no histórico (sem status anterior, com status novo Recebido).

### 5.2 Triagem e mudança de status (passos 5 e 6)
- [x] Receber o novo status e, opcionalmente, uma observação.
- [x] Consultar a máquina de estados. Transição não permitida devolve 422, informando quais transições são válidas a partir do status atual.
- [x] Ao passar para Disponível, conferir se a validade não venceu. Se venceu, bloquear e orientar o descarte.
- [x] Gravar a mudança de status e o registro de histórico **na mesma transação**: ou os dois são salvos, ou nenhum.
- [x] Registrar no histórico o gestor que fez a alteração (vindo do token).

### 5.3 Descarte (FA-01)
- [x] Permitir passar de Em Triagem para Descartado/Inapto.
- [x] Exigir uma observação com o motivo (vencido ou avariado).
- [x] O item descartado deixa de contar no estoque disponível, mas continua no banco para fins de histórico.

### 5.4 Saldo do estoque
- [x] Somar a quantidade apenas dos itens com status Disponível.
- [x] Agrupar por categoria.
- [x] Informar à parte quantos itens estão aguardando triagem (Recebido e Em Triagem).
- [x] Esse saldo será reutilizado pelo dashboard (fase 08).

### 5.5 Listagem
- [x] Filtros por categoria, status e localização no estoque.
- [x] Filtro de itens que vencem nos próximos N dias, para priorizar a distribuição.
- [x] Ordenação por data de recebimento ou por validade.
- [x] A consulta individual traz o histórico completo de status, em ordem cronológica.

## Cenários para validar no Postman
- [x] Entrada válida devolve 201 com status Recebido e um registro de histórico.
- [x] Quantidade zero ou negativa devolve 400.
- [x] Recebido para Disponível (pulando a triagem) devolve 422.
- [x] Recebido, Em Triagem, Disponível e Entregue em sequência: todas as transições funcionam e o histórico tem 4 registros.
- [x] Em Triagem para Descartado/Inapto sem motivo devolve 400. Com motivo, devolve 200.
- [x] O saldo do estoque não conta itens descartados nem entregues.

## Critério de conclusão
- [x] O diagrama de atividades da AV2 pode ser percorrido inteiro pela API, nos dois caminhos (apto e inapto).
- [x] Toda mudança de status gera histórico com autor e data.
- [x] O saldo do estoque está correto em todos os cenários acima.

## Decisões
- **Rotas** (todas exigem JWT):
  - `POST /api/suprimentos`: registrar entrada.
  - `GET /api/suprimentos`: listar. Filtros `categoria`, `status`, `localizacaoEstoque` (busca parcial), `venceEmDias`, `ordenarPor` (`dataRecebimento` ou `dataValidade`), `ordem` (`asc` ou `desc`), `pagina` e `limite` (máximo 100).
  - `GET /api/suprimentos/saldo`: saldo do estoque.
  - `GET /api/suprimentos/:id`: consulta com o histórico em ordem cronológica.
  - `PATCH /api/suprimentos/:id/status`: corpo `{ status, observacao }`. Segue o padrão `/:id/status` usado em voluntários e doações; a AV2 mostra `PATCH /suprimentos/:id`.
- **Camadas:** rotas → controller → service → repositório + validator, como nos módulos de voluntários e doações. A regra de negócio fica no `suprimentoService`; o controller só traduz HTTP.
- **Máquina de estados** em `TRANSICOES_PERMITIDAS` (`src/constants/suprimento.js`). O service só consulta essa estrutura.
- **Códigos HTTP:** dado inválido ou faltando (inclusive descarte sem motivo) → 400. Transição fora da máquina de estados, estado final ou item vencido indo para Disponível → 422, com a lista de transições válidas na mensagem. Id inexistente ou não numérico → 404.
- **Códigos de categoria, estado e status** aceitos em qualquer caixa ("alimentos", "em_triagem") e gravados em maiúsculas.
- **Item vencido:** a entrada é aceita (o item chega vencido e vai para a triagem), mas a passagem para Disponível é bloqueada com orientação para descartar. Vencer hoje ainda conta como dentro da validade.
- **Histórico na entrada:** o primeiro registro leva a observação "Entrada registrada." e o gestor do token.
- **Transação com bloqueio de linha** (`SELECT ... FOR UPDATE`) na mudança de status: duas requisições simultâneas não conseguem partir do mesmo status. Testado: uma recebe 200 e a outra 422, e o histórico não duplica.
- **"Hoje" no fuso de Brasília** (`src/utils/data.js`), qualquer que seja o fuso do servidor ou do container. Vale para a data de recebimento futura, a validade e o filtro de vencimento.
- **Filtro `venceEmDias=N`:** validade entre hoje e hoje + N. Sem filtro de status, ignora itens entregues e descartados (já saíram do estoque).
- **Ordenação:** por data de recebimento, mais recente primeiro (padrão); por validade, mais próxima primeiro, com itens sem validade no fim.
- **Saldo do estoque:** `disponivel` (itens e quantidade, total e por categoria, sempre com as 4 categorias), `aguardandoTriagem` (Recebido + Em Triagem, também por categoria) e `vencendoEmBreve` (itens ainda em estoque que vencem em até 30 dias, `ALERTA_VENCIMENTO_DIAS`). Calculado na hora, sem coluna de saldo. A fase 08 reaproveita `suprimentoService.saldo()`.
- **Resposta com `proximosStatus`:** cada suprimento devolvido traz a lista de status para os quais pode ir, para o front-end montar o seletor sem repetir a regra.
