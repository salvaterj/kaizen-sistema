# KAI ZEN Experience — Especificação do sistema

## Contexto

A KAI ZEN Experience (Chef Bruno Kaizen, Portugal) faz private chef de luxo: jantares e almoços privados, aniversários, eventos de empresa e estadias com chef residente em villas. Hoje a operação está espalhada por um ClickUp com uma só licença (usado como dossiê de eventos e calendário), uma planilha Excel de custos e uma planilha de relação com o cliente.

Decisão da reunião de 24/11/2026: construir um sistema próprio, alojado numa VPS, sem custo por utilizador. **O dossiê de eventos é o núcleo e constrói-se primeiro**; tudo o resto se alimenta dele. Durante a transição a equipa continua a alimentar o ClickUp e a planilha para não perder dados.

## Equipa e papéis

| Pessoa | Função | Papel no sistema |
| --- | --- | --- |
| Bruno | Direção · Chef executivo | DIRECAO |
| Kimi | Operação e RH (e às vezes comercial) | DIRECAO |
| Júlia | F&B (Food & Beverage) | EQUIPA |
| Ricardo | Comercial (prospecção, pré-dossiê) | EQUIPA |
| Gustavo | Cozinha | EQUIPA |
| Matheus | Sala | EQUIPA |

- **DIRECAO** vê custos, fornecedores com valores, margens e metas em euros. Gere a equipa, as listas e os parâmetros.
- **EQUIPA** vê tudo o que é operação. Da meta vê só a percentagem do mês ("para saberem quanto estamos a conseguir seguir a faturação").
- **LEITURA** (futuro: chefs e freelancers) vê só a ficha do cliente e os dossiês onde está escalado.

Fluxo real (Kimi): o Ricardo dá o briefing e, a partir daí, Kimi (operação e RH) e Júlia (F&B) atuam em simultâneo. É um "livro aberto": todos veem tudo, mas cada um tem o seu Hoje para priorizar.

## Módulos

| Módulo | O que é | Prioridade |
| --- | --- | --- |
| Entrar / sessão | Login por email (magic link) | 1 |
| Dossiês | Um por evento: Comercial → F&B → Operação → Pós-evento; portões; anexos; comentários com @menção; tarefas; custos | **1 — núcleo** |
| Calendário | Mês, a partir das datas dos dossiês; estadias ocupam vários dias; filtro "só onde estou" | 1 |
| Clientes e ficha | Perfil, alergias a vermelho, preferências, datas, mimos, histórico de eventos | 1 |
| Tarefas | Responsável, vencimento, ligação a dossiê ou cliente; vistas Minhas / Equipa / Concluídas | 1 |
| Hoje | Painel por pessoa (ver regras §13) | 1 |
| Pipeline | Kanban de 5 etapas; pré-dossiê; Ganho → dossiê | 2 |
| Custos e fornecedores | Lançamentos por evento ou da empresa; filtros; margem real | 2 |
| Datas especiais | Inclui aniversários; reposição anual | 2 |
| Parceiros | Cadência de contacto; leads e valor trazido | 2 |
| Ocorrências | Reclamações até resolver | 2 |
| Relacionamento | Eventos da empresa, convidados, follow-up | 3 |
| Metas | Meta mensal vs. real | 3 |
| Rotina | 21 tarefas com checklist por período | 3 |
| Mensagens-modelo | 7 modelos com campos preenchidos | 3 |
| Definições | Equipa, listas, parâmetros, exportação | 1 (mínimo) → 3 |

O protótipo já tem todos os módulos a funcionar com armazenamento local. Usem-no como especificação viva: abram `prototipo/kaizen-prototipo.html` no navegador, entrem como Kimi (direção) e depois como Gustavo (equipa) para ver as diferenças de permissão.

## Ecrãs-chave

### Dossiê (o ecrã mais importante)

- **Cabeçalho:** estado (calculado), nº, ocasião, anel de prontidão, nome do cliente, data(s), horário, cidade, pessoas, língua. Faixa vermelha com restrições e alergias, sempre visível.
- **Ações:** Ficha do cliente, Mensagem ao cliente, Nova tarefa, Anexar, Lançar custo (direção), Confirmar venda (se pré-dossiê).
- **Blocos**, cada um com o seu Editar:
  1. Prontidão (5 portões com quem/quando)
  2. Valores (vendido, fatura/IVA, sem IVA, travel fee, sinal, pagamento final; custos e margem só para a direção)
  3. Comercial
  4. F&B (chef, staff de cozinha, fornecedores, menu aprovado, equipamentos como checklist)
  5. Operação (staff de sala, itinerário como timeline)
  6. Pós-evento (satisfação, feedback, notas para o próximo, pós-serviço)
  7. Tarefas ligadas
  8. Anexos
  9. Custos do evento (direção)
- **Comentários** no fim, com @menção.

Campos e notas de modelação: `referencias/dossie-operacional-dicionario-de-campos.pdf` (26 campos, com o exemplo "Paty").

### Ficha do cliente

Ordem: alergias a vermelho → botões (ligar, email, WhatsApp, PA, novo dossiê, novo lead, nova data, mimo, ocorrência) → nota do último evento → próximos eventos → Preferências, Valor, Próximos passos, Datas, Pipeline, Ocorrências, Identificação, Relação e mimos → histórico de eventos (mais recente primeiro; satisfação ≤ 3 destacada).

Briefing original: `referencias/briefing-hospitality-client-management.txt`.

### Hoje

Ver regras §13. A organização foi aprovada pelo Ricardo ("consigo ter 70 milhões de clientes e não me perder"). Coluna direita: próximos eventos, rotina do dia, meta do mês (%), carteira, comercial e resultados (direção).

## Requisitos não funcionais

- **Mobile primeiro para consultar, computador para preencher.** Navegação inferior no telemóvel com 5 itens: Hoje, Calendário, Dossiês, Clientes, Mais.
- **RGPD:** dados em servidor na UE; consentimento por cliente; exportação e apagamento (anonimização) a pedido; `RegistoAuditoria` para ver, editar, apagar e exportar dados de clientes; alergias, família e moradas tratados como sensíveis.
- **Anexos:** upload direto para armazenamento S3-compatível (Cloudflare R2, ou MinIO na própria VPS), com URLs assinadas.
- **Exportação para Excel** de qualquer lista (o protótipo exporta 8 folhas).
- **Notificações (fase 2):** resumo da manhã, data especial a 6 e a 1 semana, follow-up no dia, "preencher o report" no dia seguinte ao evento, parceiro sem contacto há 30 dias. Começar por email; push via PWA depois.
- **PWA instalável** (manifest, ícone nautilus) em vez de app nativa, pelo menos na v1.

## Fora de âmbito por agora

- RH interno (salários declarados vs. líquidos, segurança social, subsídios): espera validação da contabilista.
- Sincronização automática com o CRM do parceiro: depende de existir API.
- Itens de menu reutilizáveis, travel fee automático por distância, restrições por convidado: evoluções sugeridas no dicionário de campos.

## Dados a importar

1. ClickUp: dossiês concluídos e em curso (o conector ClickUp do Claude extrai campos personalizados por ID de tarefa).
2. Planilha de custos da Kimi: lançamentos, fornecedores, categorias.
3. `referencias/planilha-prototipo-hospitality.xlsx`: estrutura e listas de relação com o cliente.
4. Exportação do protótipo (Definições › Exportar cópia, JSON) se alguém já tiver dados de teste que queira manter.
