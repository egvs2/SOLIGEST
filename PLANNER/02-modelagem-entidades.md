# Fase 02: Modelagem das Entidades

**Responsáveis:** Emerson (GestorONG, Voluntario, DoacaoFinanceira) e Fernando (Suprimento, AtendimentoSocial, HistoricoStatusSuprimento)
**Sprint:** 2 (semanas 4–6)
**Requisitos relacionados:** RF-01 a RF-04, RNF-03
**Depende de:** Fase 01

## Objetivo
Criar no banco todas as entidades do diagrama de classes da AV2 (seção 4.3), com tipos, restrições e relacionamentos corretos.

## Regras gerais para todos os modelos
- Nomes de tabelas e colunas em português e no padrão definido no TAP (seção Padronização de Nomenclaturas).
- Todas as tabelas com data de criação e de atualização automáticas.
- Cada modelo tem a sua migration correspondente.
- Campos de status usam lista fechada de valores (enum), nunca texto livre.
- Valores em dinheiro usam tipo decimal, nunca ponto flutuante.

## Tarefas

### 2.1 GestorONG (Emerson)
- [ ] Campos: nome, e-mail e hash da senha.
- [ ] E-mail obrigatório, com formato válido e único.
- [ ] A senha nunca é gravada em texto puro: gerar o hash antes de salvar, de forma automática, no ciclo de vida do modelo.
- [ ] O hash da senha nunca aparece nas respostas da API (escopo padrão do modelo exclui o campo).

### 2.2 Voluntario (Emerson)
- [ ] Campos: nome completo, CPF, e-mail, telefone/WhatsApp, disponibilidade de horário, área de atuação e status.
- [ ] CPF guardado só com dígitos (sem pontos e traço) e com índice único no banco, como segunda barreira contra duplicidade.
- [ ] Status com os valores Ativo e Inativo. Valor padrão: Ativo.
- [ ] Disponibilidade de horário em texto descritivo nesta versão (por exemplo, "segunda a sexta, manhã").

### 2.3 Suprimento (Fernando)
- [x] Campos: categoria, descrição do item, quantidade, estado de conservação, data de validade, data de recebimento, localização no estoque, nome do doador (opcional) e status.
- [x] Categoria com os valores: Alimentos, Roupas, Remédios e Utensílios.
- [x] Status com os valores: Recebido, Em Triagem, Disponível, Entregue e Descartado/Inapto. Valor padrão: Recebido.
- [x] Quantidade inteira e maior que zero.
- [x] Data de validade opcional, porque roupas e utensílios não têm validade.

### 2.4 HistoricoStatusSuprimento (Fernando)
- [x] Tabela nova, que não está no diagrama da AV2, criada para atender à pós-condição de rastreabilidade do UC-02.
- [x] Campos: suprimento, status anterior, status novo, gestor que fez a alteração, data e observação (por exemplo, o motivo do descarte).
- [x] Os registros nunca são editados nem apagados.

### 2.5 AtendimentoSocial (Fernando)
- [x] Campos: nome do beneficiário, tipo de atendimento, data e hora de início, duração ou hora de fim, sala, voluntário responsável, observações e status.
- [x] Status com os valores: Agendado, Confirmado, Realizado e Cancelado. Valor padrão: Agendado.
- [x] Índice por voluntário e data, e por sala e data, para deixar rápida a verificação de choque de horário.

### 2.6 DoacaoFinanceira (Emerson)
- [ ] Campos: valor, data da doação, forma de pagamento, indicador de doação anônima, nome do doador (opcional), referência do comprovante e gestor que registrou.
- [ ] Forma de pagamento com os valores: PIX, Transferência e Boleto.
- [ ] Valor decimal maior que zero.

### 2.7 Relacionamentos (Emerson)
> **Atenção, Emerson:** as tabelas do Fernando já existem e ficaram com colunas que apontam para tabelas suas, mas ainda **sem chave estrangeira**, porque suas tabelas não existiam:
> - `atendimentos_sociais.voluntario_id` → `voluntarios.id`
> - `historico_status_suprimentos.gestor_id` → `gestores.id`
>
> Depois de criar as migrations de voluntários e gestores, crie uma migration **com data posterior** que adicione essas duas chaves estrangeiras (sugestão: ON DELETE RESTRICT para voluntário e SET NULL para gestor). Os modelos AtendimentoSocial e HistoricoStatusSuprimento já fazem a associação sozinhos quando os modelos Voluntario e GestorONG existirem.

- [ ] Voluntário tem vários atendimentos. Atendimento pertence a um voluntário (1 para 0..*, como no diagrama).
- [x] Suprimento tem vários registros de histórico. _(feito pelo Fernando junto com os modelos)_
- [ ] Gestor aparece como autor nos registros de histórico e de doação financeira.
- [ ] Impedir a exclusão física de voluntário que tenha atendimentos (restrição de chave estrangeira).
- [ ] Registrar todos os modelos e associações no arquivo índice dos modelos.

### 2.8 Dados iniciais (seed)
- [ ] Seed com um gestor administrador, com e-mail e senha lidos das variáveis de ambiente.
- [ ] Seed opcional, só para desenvolvimento, com alguns voluntários, suprimentos e atendimentos de exemplo. _(suprimentos e histórico prontos; voluntários e atendimentos pendentes)_

## Critério de conclusão
- [ ] As migrations criam todas as tabelas no MySQL, com chaves estrangeiras e índices.
- [ ] O seed cria o gestor inicial e é possível conferir no banco que a senha está como hash.
- [ ] Inserir um CPF repetido direto no banco é bloqueado pelo índice único.

## Decisões
- Foi criada a tabela HistoricoStatusSuprimento, que não está na AV2, para garantir a rastreabilidade do UC-02.
- **Valores de enum guardados como códigos** em maiúsculas e sem acento (ex.: EM_TRIAGEM, DESCARTADO, REMEDIOS). Os rótulos de exibição ("Em Triagem", "Descartado/Inapto", "Remédios") ficam em `src/constants/`, para o front-end e os relatórios usarem.
- **Estado de conservação como lista fechada:** NOVO, BOM, REGULAR e AVARIADO.
- **Data de validade obrigatória para Alimentos e Remédios**, validada no modelo. Para Roupas e Utensílios é opcional.
- **Atendimento guarda início e fim** (data_hora_inicio e data_hora_fim), e não início e duração. Assim a verificação de choque de horário da fase 06 é uma comparação direta de intervalos, que aproveita os índices. A duração padrão de 60 minutos fica em `src/constants/atendimento.js`.
- **Tipo de atendimento como texto livre** nesta versão, como no diagrama da AV2 (String).
- **Restrições também no banco (CHECK)**, além da validação do modelo: quantidade maior que zero e fim do atendimento posterior ao início.
- **Histórico imutável em duas camadas:** sem coluna updated_at, e hooks do modelo que bloqueiam alteração e exclusão (individual e em lote). No banco, a chave estrangeira com RESTRICT impede apagar um suprimento que tenha histórico.
- **Chaves estrangeiras para tabelas do Emerson adiadas** (ver o aviso na tarefa 2.7).
- **Seed de exemplo** não roda com NODE_ENV=production. Os itens têm "(demo)" no nome, para o desfazer (db:seed:undo:all) apagar só eles.
