# Fase 08: Dashboard e Relatórios

**Responsável:** Equipe
**Sprint:** 3 (semanas 7–9)
**Requisitos:** RF-05 (Relatórios gerenciais) e RF-06 (Centralização das informações)
**Depende de:** Fases 04, 05, 06 e 07

## Objetivo
Integrar os módulos em um painel único com os indicadores principais (RF-06) e emitir relatórios para a diretoria, exportáveis em PDF e em formato estruturado (RF-05).

## Parte A: Dashboard (RF-06)

### Indicadores (KPIs)
- [x] **Arrecadação:** total do mês atual e comparação com o mês anterior.
- [x] **Estoque:** quantidade disponível por categoria e itens aguardando triagem.
- [x] **Alerta de validade:** itens disponíveis que vencem nos próximos dias.
- [x] **Voluntários:** total de ativos.
- [x] **Atendimentos:** agendados para hoje e para a semana, e realizados no mês.

### Tarefas
- [x] Criar uma única rota de dashboard que devolva todos os indicadores de uma vez, evitando várias chamadas do front-end.
- [x] Reaproveitar os cálculos já feitos nas fases 05 (saldo do estoque) e 07 (total arrecadado), sem duplicar a lógica.
- [x] Fazer os cálculos com agregações no banco (soma e contagem), e não carregando todos os registros na memória.
- [x] Os números devem refletir os dados na hora da consulta, sem cache, para atender ao "tempo real" do RF-02.

## Parte B: Relatórios (RF-05)

### Relatórios exigidos
| Relatório | Conteúdo | Filtros |
|---|---|---|
| Arrecadação por período | Total geral, total por forma de pagamento e lista das doações | Data inicial e final |
| Estoque de suprimentos | Quantidade por categoria e status, e itens próximos do vencimento | Categoria |
| Horas por voluntário | Horas somadas dos atendimentos **realizados** de cada voluntário | Período e voluntário |
| Atendimentos realizados | Quantidade por tipo de atendimento e por voluntário | Período e tipo |

### Tarefas
- [x] Criar uma rota para cada relatório, todas recebendo os filtros pela consulta.
- [x] Validar os filtros: a data inicial não pode ser maior que a final e o período tem um limite máximo razoável.
- [x] Calcular as horas por voluntário a partir da duração dos atendimentos com status Realizado.
- [x] Respeitar a LGPD: relatórios de arrecadação não mostram o nome de doadores anônimos, e relatórios de atendimento podem omitir o nome do beneficiário (só totais).

### Exportação
- [x] Cada relatório pode ser devolvido em três formatos: JSON (para a tela), CSV (formato estruturado, abre no Excel) e PDF (formato imprimível).
- [x] O formato é escolhido por um parâmetro da requisição.
- [x] O PDF traz cabeçalho com o nome da ONG, o título do relatório, o período filtrado e a data de emissão.
- [x] Escolher uma biblioteca de geração de PDF no servidor e reaproveitá-la no comprovante da fase 07.
- [x] No CSV, usar ponto e vírgula como separador e codificação compatível com o Excel em português.

## Critério de conclusão
- [x] O dashboard devolve todos os KPIs em uma única chamada, com valores que batem com o banco.
- [x] Os quatro relatórios funcionam nos três formatos.
- [x] Os PDFs abrem corretamente e estão legíveis para impressão.

## Decisões
- **Geração de PDF:** Implementado gerador PDF 1.4 nativo multipágina em `src/utils/pdf.js` (sem dependências externas), com cabeçalho institucional, quebra automática de linha e rodapé paginado.
- **Geração de CSV:** Implementado utilitário `src/utils/csv.js` com separador ponto e vírgula (`;`) e BOM UTF-8 (`\uFEFF`) para compatibilidade direta com Excel em português.
- **Período máximo de consulta:** Definido limite de 366 dias entre `dataInicio` e `dataFim` em `src/validators/relatorioValidator.js`.
- **Privacidade (LGPD):** Doações anônimas ocultam `nomeDoador` (exibindo `"Anonimo"`) e o relatório de atendimentos realizados retorna exclusivamente totais agregados por tipo e por voluntário, sem expor dados de beneficiários.
