# Fase 02: Modelagem das Entidades

**Responsáveis:** Fernando (GestorONG, Voluntario, DoacaoFinanceira, Suprimento, AtendimentoSocial, HistoricoStatusSuprimento).
**Status:** concluída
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
- [x] Campos: nome, e-mail e hash da senha.
- [x] E-mail obrigatório, com formato válido e único.
- [x] A senha nunca é gravada em texto puro: gerar o hash antes de salvar, de forma automática, no ciclo de vida do modelo.
- [x] O hash da senha nunca aparece nas respostas da API (escopo padrão do modelo exclui o campo).

### 2.2 Voluntario (Emerson)
- [x] Campos: nome completo, CPF, e-mail, telefone/WhatsApp, disponibilidade de horário, área de atuação e status.
- [x] CPF guardado só com dígitos (sem pontos e traço) e com índice único no banco, como segunda barreira contra duplicidade.
- [x] Status com os valores Ativo e Inativo. Valor padrão: Ativo.
- [x] Disponibilidade de horário em texto descritivo nesta versão (por exemplo, "segunda a sexta, manhã").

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
- [x] Campos: valor, data da doação, forma de pagamento, indicador de doação anônima, nome do doador (opcional), referência do comprovante e gestor que registrou.
- [x] Forma de pagamento com os valores: PIX, Transferência e Boleto.
- [x] Valor decimal maior que zero.

### 2.7 Relacionamentos (Emerson)
> As chaves estrangeiras pendentes (`atendimentos_sociais.voluntario_id` → `voluntarios.id` com RESTRICT e `historico_status_suprimentos.gestor_id` → `gestores.id` com SET NULL) foram criadas na migration `20261214100300-add-fks-atendimentos-historico`.

- [x] Voluntário tem vários atendimentos. Atendimento pertence a um voluntário (1 para 0..*, como no diagrama).
- [x] Suprimento tem vários registros de histórico. _(feito pelo Fernando junto com os modelos)_
- [x] Gestor aparece como autor nos registros de histórico e de doação financeira.
- [x] Impedir a exclusão física de voluntário que tenha atendimentos (restrição de chave estrangeira).
- [x] Registrar todos os modelos e associações no arquivo índice dos modelos.

### 2.8 Dados iniciais (seed)
- [x] Seed com um gestor administrador, com e-mail e senha lidos das variáveis de ambiente.
- [x] Seed opcional, só para desenvolvimento, com alguns voluntários, suprimentos e atendimentos de exemplo.

## Critério de conclusão
- [x] As migrations criam todas as tabelas no MySQL, com chaves estrangeiras e índices.
- [x] O seed cria o gestor inicial e é possível conferir no banco que a senha está como hash.
- [x] Inserir um CPF repetido direto no banco é bloqueado pelo índice único.

## Decisões
- Foi criada a tabela HistoricoStatusSuprimento, que não está na AV2, para garantir a rastreabilidade do UC-02.
- **Valores de enum guardados como códigos** em maiúsculas e sem acento (ex.: EM_TRIAGEM, DESCARTADO, REMEDIOS). Os rótulos de exibição ("Em Triagem", "Descartado/Inapto", "Remédios") ficam em `src/constants/`, para o front-end e os relatórios usarem.
- **Estado de conservação como lista fechada:** NOVO, BOM, REGULAR e AVARIADO.
- **Data de validade obrigatória para Alimentos e Remédios**, validada no modelo. Para Roupas e Utensílios é opcional.
- **Atendimento guarda início e fim** (data_hora_inicio e data_hora_fim), e não início e duração. Assim a verificação de choque de horário da fase 06 é uma comparação direta de intervalos, que aproveita os índices. A duração padrão de 60 minutos fica em `src/constants/atendimento.js`.
- **Tipo de atendimento como texto livre** nesta versão, como no diagrama da AV2 (String).
- **Restrições também no banco (CHECK)**, além da validação do modelo: quantidade maior que zero e fim do atendimento posterior ao início.
- **Histórico imutável em duas camadas:** sem coluna updated_at, e hooks do modelo que bloqueiam alteração e exclusão (individual e em lote). No banco, a chave estrangeira com RESTRICT impede apagar um suprimento que tenha histórico.
- **Chaves estrangeiras para voluntários e gestores** criadas numa migration posterior às tabelas (ver tarefa 2.7).
- **Tabela de gestores chama-se `gestores`**, com e-mail único (índice `uq_gestores_email`), guardado sempre em minúsculas.
- **Hash da senha:** o modelo recebe a senha num campo virtual (`senha`, nunca gravado) e gera o `senha_hash` com bcryptjs (custo 10, em `src/constants/gestor.js`) nos hooks do modelo. Senha entre 8 e 72 caracteres (72 é o limite do bcrypt). O escopo padrão exclui o hash; o login da fase 03 usa o escopo `comSenha` e o método `verificarSenha`. O `toJSON` também remove o hash, como segunda barreira.
- **CPF do voluntário** guardado com 11 dígitos (CHAR(11)): o modelo tira a máscara e valida os dígitos verificadores (`src/utils/cpf.js`, reaproveitável na fase 04). No banco: índice único `uq_voluntarios_cpf` e CHECK que só aceita 11 dígitos.
- **Todos os campos do voluntário são obrigatórios** (nome, CPF, e-mail, telefone, disponibilidade e área de atuação), como no formulário do UC-01. E-mail do voluntário não é único.
- **Exclusão lógica do voluntário** pelos métodos `ativar` e `inativar` do modelo (diagrama da AV2).
- **Doação financeira já nasce com estorno** (regra da fase 07): colunas `status` (CONFIRMADA ou ESTORNADA, padrão CONFIRMADA) e `motivo_estorno`, obrigatório quando estornada. Valor em DECIMAL(12,2) com CHECK maior que zero. Doação anônima apaga o nome do doador ao salvar. Gestor que registrou com SET NULL, para o registro financeiro sobreviver ao gestor.
- **Seed do administrador** lê ADMIN_NOME, ADMIN_EMAIL e ADMIN_SENHA (ver `.env.example`), roda em todos os ambientes e não duplica o gestor se o e-mail já existir. Sem e-mail ou com senha curta, o seed para com erro.
- **Seed de exemplo de voluntários e atendimentos** só fora de produção, com "(demo)" nos nomes e CPFs de teste com dígitos válidos. Inclui um voluntário inativo e atendimentos em todos os status.
- **Seed de exemplo** não roda com NODE_ENV=production. Os itens têm "(demo)" no nome, para o desfazer (db:seed:undo:all) apagar só eles.
