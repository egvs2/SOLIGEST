# Fase 04: UC-01 Cadastrar e Gerenciar Voluntários

**Responsável:** Emerson
**Sprint:** 2–3
**Requisito:** RF-01 (prioridade Alta)
**Depende de:** Fases 01, 02 e 03

## Objetivo
Implementar o cadastro e o controle de voluntários conforme o UC-01 da AV2, incluindo o fluxo principal, o FA-01 (CPF já cadastrado) e o FE-01 (campos inválidos).

## Referências na AV2
- Caso de uso: seção 2.1
- Classes VCP: seção 3.2.1 (VoluntarioController com cadastrarVoluntario, validarCPF e verificarDuplicidade)
- Sequência: seção 3.3.1

## Rotas previstas
| Ação | Método | Resultado esperado |
|---|---|---|
| Cadastrar voluntário | POST | 201 com o registro criado |
| Listar voluntários | GET | 200 com a lista paginada |
| Consultar um voluntário | GET por id | 200, ou 404 se não existir |
| Atualizar dados | PUT por id | 200 com o registro atualizado |
| Inativar ou reativar | PATCH de status | 200 |

## Tarefas

### 4.1 Validação (FE-01)
- [ ] Campos obrigatórios: nome completo, CPF, e-mail, telefone, disponibilidade e área de atuação.
- [ ] Nome com tamanho mínimo e sem números.
- [ ] CPF: remover a máscara, conferir os 11 dígitos, rejeitar sequências repetidas (como 111.111.111-11) e validar os dois dígitos verificadores.
- [ ] E-mail com formato válido.
- [ ] Telefone com DDD e 10 ou 11 dígitos.
- [ ] Se algum campo falhar, responder 400 listando **cada campo inválido e o motivo**, para que o front-end destaque o campo certo.
- [ ] Colocar a validação em uma camada própria (middleware de validação ou funções puras), para ser testada isoladamente na fase 10.

### 4.2 Cadastro e duplicidade (fluxo principal e FA-01)
- [ ] Depois da validação, buscar no banco um voluntário com o mesmo CPF (passo 3 do diagrama de sequência).
- [ ] Se existir, interromper e responder 409 com a mensagem "voluntário já possui cadastro", indicando o campo CPF.
- [ ] Se não existir, gravar com status Ativo e responder 201.
- [ ] Tratar também o erro de índice único do banco como 409, para o caso de dois cadastros simultâneos.

### 4.3 Consulta e listagem
- [ ] Listagem paginada, com filtros por status, área de atuação e busca por nome.
- [ ] Por padrão, listar só voluntários ativos.
- [ ] Na listagem, CPF mascarado (fase 03). Na consulta individual, CPF completo.

### 4.4 Atualização
- [ ] Permitir alterar todos os dados, aplicando as mesmas validações do cadastro.
- [ ] Se o CPF for alterado, verificar a duplicidade de novo, ignorando o próprio registro.

### 4.5 Exclusão lógica
- [ ] Não existe exclusão física de voluntário. "Excluir" significa mudar o status para Inativo.
- [ ] Voluntário inativo não pode ser escolhido em novos atendimentos (regra usada na fase 06).
- [ ] Permitir reativar o voluntário.

## Cenários para validar no Postman
- [ ] Cadastro válido devolve 201 com status Ativo.
- [ ] CPF já cadastrado devolve 409.
- [ ] CPF com dígito verificador errado devolve 400, apontando o campo CPF.
- [ ] Vários campos vazios devolvem 400 listando todos eles.
- [ ] Inativar e depois listar: o voluntário não aparece no filtro padrão.

## Critério de conclusão
- [ ] O fluxo principal, o FA-01 e o FE-01 da AV2 funcionam.
- [ ] Todas as rotas exigem autenticação.
- [ ] As regras de validação estão isoladas e prontas para os testes unitários.

## Decisões
_Registrar aqui as escolhas feitas durante a fase._
