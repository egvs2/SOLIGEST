# Fase 07: Doações Financeiras

**Responsável:** Emerson
**Sprint:** 3 (semanas 7–9)
**Requisito:** RF-02 (prioridade Alta)
**Depende de:** Fases 01, 02 e 03

## Objetivo
Registrar e acompanhar as entradas financeiras da ONG com rastreabilidade completa, alimentando os relatórios de arrecadação.

## Observação
O RF-02 é prioridade Alta no levantamento de requisitos, mas **não tem caso de uso detalhado na AV2**. Também não existem controller nem rotas para ele na estrutura de pastas atual, então esses arquivos precisam ser criados. O modelo DoacaoFinanceira aparece no diagrama de classes (seção 4.3), com o método emitirComprovante.

## Rotas previstas
| Ação | Método | Resultado esperado |
|---|---|---|
| Registrar doação | POST | 201 |
| Listar doações | GET | 200 com a lista paginada e filtrada |
| Consultar doação | GET por id | 200 |
| Emitir comprovante | GET de comprovante | 200 com o documento |
| Estornar ou cancelar | PATCH de status | 200 |

## Tarefas

### 7.1 Estrutura
- [ ] Criar o controller e o arquivo de rotas de doações financeiras, seguindo o mesmo padrão dos outros módulos.
- [ ] Registrar as rotas no ponto central e protegê-las com o middleware de autenticação.

### 7.2 Registro
- [ ] Campos obrigatórios: valor, data da doação e forma de pagamento.
- [ ] Campos opcionais: nome do doador e referência do comprovante (por exemplo, o código da transação PIX).
- [ ] Valor maior que zero, com no máximo duas casas decimais.
- [ ] Forma de pagamento restrita a PIX, Transferência e Boleto.
- [ ] Data da doação não pode ser futura.
- [ ] Se a doação for anônima, ignorar e não gravar o nome do doador.
- [ ] Registrar o gestor que lançou a doação.

### 7.3 Rastreabilidade
- [ ] Doações não podem ser apagadas nem ter o valor alterado depois de registradas.
- [ ] Correções são feitas por estorno: a doação é marcada como estornada, com motivo, e um novo lançamento é registrado se for o caso.
- [ ] Doações estornadas não entram nos totais.

### 7.4 Comprovante
- [ ] Gerar um comprovante simples de recebimento, com número do registro, data, valor, forma de pagamento e nome da ONG.
- [ ] Em doação anônima, o comprovante não exibe o doador.
- [ ] Pode ser gerado em PDF, aproveitando a mesma biblioteca da fase 08.

### 7.5 Listagem e totais
- [ ] Filtros por período, forma de pagamento e anônima ou identificada.
- [ ] Devolver junto o total do período filtrado.
- [ ] O total de arrecadação será reutilizado pelo dashboard e pelos relatórios (fase 08).

## Critério de conclusão
- [ ] Registro, listagem, estorno e comprovante funcionam pelo Postman.
- [ ] Doação anônima não expõe o nome do doador em nenhuma resposta.
- [ ] O total do período bate com a soma manual das doações não estornadas.

## Decisões
_Registrar aqui as escolhas feitas durante a fase._
