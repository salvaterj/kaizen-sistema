# Regras de negócio e cálculos

Tudo o que é "automático" calcula-se no servidor, a partir dos dados guardados. Nada destes valores é coluna na base de dados, exceto onde indicado. As regras abaixo são as que o protótipo (`prototipo/kaizen-prototipo.html`) já executa; quando houver dúvida, o protótipo é a referência de comportamento.

Os limites marcados com ⚙︎ vêm da tabela `Parametro` e são editáveis em Definições.

## 1. Valores de um dossiê (Evento)

| Valor | Regra |
| --- | --- |
| Valor sem IVA | Sem fatura: `valorVendido`. Com fatura: `valorVendido ÷ (1 + taxaIva/100)`. Taxa por omissão 23%. |
| Sinal considerado | `valorSinal` se `sinalRecebido`, senão 0 |
| Saldo a receber | 0 se `pagoFinal`; senão `max(0, valorVendido + travelFee − sinal)` |
| Custos do evento | soma de `Custo.valor` com `eventoId` = evento |
| Custos em aberto | soma dos custos do evento com `pago = false` |
| Margem real | `valorSemIva − custos` |
| Margem % | `margem ÷ valorSemIva` |

A margem usa sempre o valor **sem IVA** (pedido da Kimi: a planilha distorcia a margem). Sem custos lançados a margem aparece a 100%, o que é irreal; o ecrã avisa.

## 2. Estado do dossiê (calculado, nunca guardado)

Por ordem de avaliação:

1. `fase = CANCELADO` → **Cancelado**
2. `fase = PRE_DOSSIE` → **Pré-dossiê**
3. Data de fim (ou início, se não houver fim) já passou:
   - `pagoFinal` → **Executado**
   - senão → **Pagamento pendente** (alerta vermelho)
4. `pagoFinal` → **Pago**
5. `sinalRecebido` → **Sinal recebido**
6. senão → **Vendido**

## 3. Portões de prontidão

Cinco checkboxes: Sinal recebido, Menu aprovado anexado, Grupo de WhatsApp criado, Horário de chegada avisado ao cliente, Briefing dado à equipa.

- Prontidão = nº de portões marcados / 5. Na UI aparece como anel de 5 segmentos.
- Cada marcação ou desmarcação grava `PortaoRegisto` (quem, quando). A UI mostra o último registo ao lado do portão.
- Alerta no Hoje: evento com início nos próximos 7 dias e prontidão < 5/5.

## 4. Cliente

| Valor | Regra |
| --- | --- |
| Eventos contados | Só dossiês `CONFIRMADO` com data ≤ hoje (pré-dossiês e cancelados não contam) |
| Nº de eventos, receita, ticket médio | contagem; soma de `valorVendido`; receita ÷ nº |
| Último evento, dias desde | data máxima dos eventos contados |
| Estado | 0 eventos → **Novo**; último ≤ 180 dias ⚙︎ → **Ativo**; ≤ 365 dias ⚙︎ → **Em risco**; depois → **Inativo** |
| Alergias mostradas num dossiê | `Evento.restricoes` se preenchido, senão `Cliente.alergias` |
| Nota no topo da ficha | `notasProximo` do evento passado mais recente que a tenha |

## 5. Datas especiais (inclui o aniversário do próprio cliente)

| Valor | Regra |
| --- | --- |
| Próxima ocorrência | dia/mês da data original no ano corrente; se já passou, no ano seguinte |
| Dias até | próxima ocorrência − hoje |
| Feito | `feitoAno` == ano da próxima ocorrência (repõe-se sozinho no ano seguinte) |
| Alerta | Feito → **Feito**; ≤ 7 dias → **URGENTE**; ≤ 42 dias ⚙︎ → **Preparar** |

## 6. Pipeline

| Valor | Regra |
| --- | --- |
| Probabilidade | por etapa ⚙︎: Lead 10%, Proposta 30%, Negociação 60%, Ganho 100%, Perdido 0% |
| Valor ponderado | valor × probabilidade |
| Situação do follow-up | só etapas abertas: data passou → ATRASADO; hoje → HOJE; ≤ 7 dias → Esta semana |
| Taxa de conversão | ganhos ÷ (ganhos + perdidos) |

Fluxo:
- **Pré-dossiê**: de um lead aberto com cliente, cria `Evento` com `fase = PRE_DOSSIE` e liga `Oportunidade.eventoId`.
- **Ganho**: se já existe pré-dossiê → passa a `CONFIRMADO`. Se não → oferece criar o dossiê pré-preenchido (cliente, data, ocasião, pessoas, valor, quem prospectou). Lead sem cliente → primeiro cria o cliente.
- **Perdido**: pede o motivo.

## 7. Tarefas

- Situação: data passou → Atrasada; hoje → Hoje; ≤ 3 dias → Em breve.
- Hoje de cada pessoa: as suas atrasadas, de hoje e dos próximos 3 dias.
- Vista Equipa: por membro, abertas, atrasadas e feitas nos últimos 7 dias.

## 8. Comentários e menções

- `@Nome` no texto → procura o membro pelo primeiro nome, sem acentos e sem maiúsculas.
- Cria `Mencao`; aparece no Hoje do mencionado até ele abrir o dossiê (`lidaEm`).

## 9. Parceiros

- Próximo contacto = último contacto + 30 dias ⚙︎.
- Situação: sem último contacto → Sem registo; passou → ATRASADO; ≤ 7 dias → Esta semana.
- Leads, ganhos e valor ganho vêm do Pipeline (`parceiroId`).

## 10. Ocorrências

- Abrem-se automaticamente (com formulário pré-preenchido) quando o pós-evento marca `reclamacao`.
- Dias em aberto: até `dataResolucao` se resolvida; senão até hoje.
- Ao passar a Resolvida sem data, grava hoje.

## 11. Eventos de relacionamento

- Resumo por evento: convidados, convites enviados, confirmados (Sim), pessoas confirmadas, custo por pessoa = orçamento ÷ pessoas.
- Depois da data: lista de follow-up de todos os confirmados, a fazer em 7 dias.

## 12. Metas (por mês)

Meta de faturação e de nº de serviços introduzidas à mão (`Meta`). Contra o real: faturação, % atingido, serviços, margem, satisfação média, leads, ganhos, perdidos, conversão. O real conta dossiês confirmados com data no mês e ≤ hoje.

## 13. Painel Hoje (por utilizador)

Ordem das linhas (a organização foi aprovada pelo Ricardo; não mudar a estrutura):

1. As minhas tarefas atrasadas
2. As minhas tarefas para hoje
3. Menções para mim nos dossiês
4. Eventos nos próximos 7 dias com portões em falta
5. Eventos com pagamento pendente
6. Follow-ups atrasados
7. Follow-ups para hoje
8. Datas especiais nos próximos 7 dias
9. Aniversários de clientes nos próximos 7 dias
10. Eventos sem pós-serviço
11. Ocorrências por resolver
12. Parceiros por contactar
13. Contactos de clientes vencidos
14. Follow-up de convidados após evento
15. Clientes sem consentimento RGPD
16. As minhas tarefas nos próximos 3 dias *(não conta para o número vermelho)*
17. Datas a preparar (próximas 6 semanas) *(não conta para o número vermelho)*

Linhas a zero ficam esbatidas; linhas com itens ficam em negrito com número vermelho. O número na navegação é a soma das linhas 1–15.

## 14. Rotina

21 tarefas fixas (lista em `prototipo`, constante `ROTINA`), por frequência. A caixa repõe-se por período: dia, semana (segunda a domingo), mês, trimestre, ano. Tarefas "por serviço" não têm caixa.

## 15. Mensagens-modelo

Substituições a partir da ficha:
- `[Nome]` → nome do cliente (ou contacto do parceiro).
- `[preferência]`, `[detalhe que sabemos que gostam]` → primeiro item de `prefGastronomia`.
- `[evento]` → ocasião + data da oportunidade aberta.
- `[do/da …]` → próxima data especial.

Envio: abre WhatsApp (`wa.me/<tel>?text=`) ou email (`mailto:`) com o texto. Envio direto via WhatsApp Business API fica para depois.
