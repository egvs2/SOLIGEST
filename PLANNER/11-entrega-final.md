# Fase 11: Entrega Final

**Responsável:** Equipe
**Sprint:** 4 (semanas 10–12)
**Requisitos:** todos
**Depende de:** todas as fases anteriores

## Objetivo
Revisar, documentar e apresentar o sistema, conferindo se tudo o que foi prometido no TAP, no Levantamento de Requisitos e na AV2 foi entregue.

## Tarefas

### 11.1 Rastreabilidade
Conferir se cada requisito tem implementação, tela e teste.

| Requisito | Back-end | Tela | Teste |
|---|---|---|---|
| RF-01 Voluntários | [ ] | [ ] | [ ] |
| RF-02 Doações Financeiras | [ ] | [ ] | [ ] |
| RF-03 Suprimentos | [ ] | [ ] | [ ] |
| RF-04 Atendimentos | [ ] | [ ] | [ ] |
| RF-05 Relatórios | [ ] | [ ] | [ ] |
| RF-06 Dashboard | [ ] | [ ] | [ ] |
| RNF-01 Plataforma Web | [ ] | [ ] | — |
| RNF-02 Usabilidade e responsividade | — | [ ] | [ ] |
| RNF-03 Banco relacional | [ ] | — | [ ] |
| RNF-04 Segurança e LGPD | [ ] | [ ] | [ ] |
| RNF-05 Testes | — | — | [ ] |

### 11.2 Revisão de segurança e LGPD
- [ ] Nenhum segredo (senha, chave do JWT) no repositório.
- [ ] Nenhuma resposta da API expõe hash de senha ou detalhes internos de erro.
- [ ] CPF mascarado nas listagens e doador anônimo protegido em todas as telas e relatórios.
- [ ] Todas as rotas de negócio exigem autenticação.
- [ ] Senhas padrão de desenvolvimento trocadas no ambiente de apresentação.

### 11.3 Revisão de qualidade
- [ ] Todos os testes passando.
- [ ] Sem avisos no console do navegador nem erros no log do servidor durante o uso normal.
- [ ] Teste manual completo de cada caso de uso, incluindo os fluxos alternativos.
- [ ] Teste no celular.

### 11.4 Documentação
- [ ] Atualizar o README da raiz com:
  - descrição do projeto e integrantes;
  - tecnologias usadas;
  - como rodar com Docker, passo a passo;
  - variáveis de ambiente necessárias;
  - como rodar migrations, seeds e testes;
  - credenciais do gestor de demonstração;
  - lista resumida das rotas da API.
- [ ] Atualizar a documentação acadêmica (AV2) se a implementação tiver mudado algo, como a tabela de histórico de status, novos status de atendimento ou a criação do módulo de doações financeiras.
- [ ] Incluir capturas de tela das principais telas.

### 11.5 Preparação da apresentação
- [ ] Popular o banco com dados de demonstração realistas.
- [ ] Montar um roteiro de demonstração: login, dashboard, cadastro de voluntário (com CPF duplicado), entrada e triagem de suprimento (com descarte), agendamento (com conflito), doação, relatório exportado em PDF.
- [ ] Preparar os slides: problema, objetivos, arquitetura, casos de uso, demonstração e testes.
- [ ] Ensaiar a apresentação e dividir as falas: cada integrante apresenta os seus casos de uso.
- [ ] Ter um plano B (vídeo gravado da demonstração) caso o ambiente falhe.

### 11.6 Fechamento
- [ ] Criar uma tag de versão final no GitHub.
- [ ] Fechar ou atualizar as tarefas no Trello.
- [ ] Marcar como concluídas todas as fases deste PLANNER.

## Critério de conclusão
- [ ] A tabela de rastreabilidade está toda marcada.
- [ ] O projeto sobe do zero seguindo só o README.
- [ ] A apresentação foi ensaiada e o plano B está pronto.

## Decisões
_Registrar aqui as mudanças feitas em relação à especificação original, para constarem na documentação final._
