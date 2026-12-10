# Relatório E2E · KAI ZEN Experience

**10 de dezembro de 2026 · Ambiente publicado · Sessão Kimi, Direção.** Teste pelo DOM e pela árvore de acessibilidade do navegador integrado. Comparação com o [protótipo de referência](../prototipo/kaizen-prototipo.html). A verificação a 390 × 844 foi feita no Calendário.

O fluxo criou um cliente, avançou um lead, confirmou e editou um dossiê, associou e concluiu uma tarefa e calculou a margem com dois custos. Os principais problemas são o atalho de associação de cliente no Pipeline, a falta de opções de remoção, a ausência de escalas no dossiê e os tempos de gravação de 5–7 s nas operações mais usadas.

| Gravidade | Achados |
| --- | --- |
| Alta | O atalho «Criar cliente e associar à oportunidade» abre um formulário genérico. A interface de Direção não oferece remoção de cliente, lead ou dossiê. |
| Média | Dossiê sem gestão de staff, fornecedores e checklist de equipamento. Data especial do alerta de Hoje sem correspondência na ficha do cliente. Gravações frequentes acima de 3 s. |
| Baixa | Grelha do Calendário exige deslocação horizontal a 390 px. Faltam atalhos, filtros e resumos presentes no protótipo. Há textos em inglês ou com vocabulário de português do Brasil. |

## Clientes · lista, criação e ficha

- **Funcionou.** Criei `[TESTE] Família Exemplo` (K-0001) com nível VIP, alergia a amendoim, aniversário em 13/12/1985 e consentimento RGPD. A ficha mostrou os quatro dados e, depois, o Dossiê #1 com data e fase. Existe atalho para tarefas filtradas pelo cliente.
- **Alta · Sem remoção de cliente.** Em Clientes → abrir K-0001 → Editar perfil, as únicas ações do formulário são Voltar e Guardar. A ficha também não oferece eliminação ou arquivo. O protótipo tem «Apagar» na edição.
- **Média · Data especial ausente na ficha.** Em Datas especiais, criar uma data para K-0001 e depois abrir o alerta correspondente em Hoje. O alerta aponta para a ficha do cliente, que mostra o aniversário e o evento, mas omite a data especial criada e a respetiva ideia.
- **Diferenças de usabilidade.** O protótipo reúne estado da relação, responsável, histórico de mimos, atalhos de mensagem e de novo lead e filtros por estado. A ficha e a lista publicadas apresentam um subconjunto. O nível é texto com sugestões em vez do seletor do protótipo.
- **Tempo.** Guardar cliente, **4,3 s**. Abrir a ficha a partir de Hoje, **3,3 s**. Primeira entrada na lista, **2,6 s**.

## Datas especiais

- **Funcionou.** Criei `[TESTE] Data especial` para 15/12, associada a K-0001. O aniversário de 13/12 e a data especial de 15/12 foram listados como urgentes e apareceram em contadores distintos de Hoje. A data especial permitiu edição e remoção.
- **Baixa · Campo obrigatório sem indicação prévia.** Em «+ Nova data», preencher Cliente, Nome da data e Data original, deixando «De quem» vazio. Guardar fica bloqueado pela validação nativa. No protótipo o campo é um seletor com «Pessoal» como valor inicial. Com «De quem» preenchido, guardou.
- **Tempo.** Guardar, **3,7 s**.

## Pipeline

- **Funcionou.** Criei `[TESTE] Lead Exemplo` (#1), com proposta de 1 000 € e follow-up para 10/12. Abri o cartão, mudei a etapa para «Proposta enviada» e guardei. O cartão passou para a coluna correta e o valor ponderado subiu de 100 € para 300 €. Hoje mostrou o follow-up.
- **Alta · Atalho de associação abre um formulário sem contexto.** Criar um lead apenas com nome e clicar em «Criar cliente e associar à oportunidade». O atalho abre `/clientes/novo` com o nome vazio. A rota recebe apenas o caminho genérico, e a ação de guardar cliente não recebe nem atualiza a oportunidade. Verifiquei a abertura do formulário no navegador e a ação no código, sem criar um segundo cliente. O protótipo preenche o nome e liga o cliente quando este é guardado.
- **Alta · Sem remoção de lead.** Abrir o cartão do lead e procurar a opção de eliminação. O formulário só oferece Guardar oportunidade. No protótipo existe «Apagar».
- **Diferenças de usabilidade.** O cartão ficou recolhido com nome e número. Para consultar o follow-up e mudar de etapa foi preciso expandir, alterar «Etapa» e guardar. O protótipo expõe mais dados no cartão e permite arrastar entre colunas. O texto «Sem cliente cadastrado» é português do Brasil.
- **Tempo.** Alterar etapa, **5,3 s**. Numa revisita, lista do Pipeline, **3,8 s**.

## Dossiês · lista e criação

- **Funcionou.** Criei o Dossiê #1 em `/dossies/novo` para K-0001, confirmado em 20/12/2026 às 19:30, inicialmente com 8 pessoas, período Jantar, ocasião `[TESTE] Dossiê Exemplo` e menu `[TESTE] Menu sem amendoim`. A ficha mostrou os dados, o número do dossiê e a alergia herdada do cliente.
- **Diferenças de usabilidade.** A lista publicada é uma tabela simples. O protótipo oferece filtros operacionais, «Só onde estou na equipa», valor vendido e saldo diretamente na lista. O formulário publicado começou com data vazia. O protótipo sugere a data de hoje.
- **Tempo.** Abrir a lista, **2,1 s**. Abrir o formulário, **1,1 s**. Criar e chegar à ficha, **7,0 s**.

## Dossiê · ficha, operação, comercial e comentários

- **Funcionou.** Marquei «Sinal recebido» e «Menu aprovado anexado». A prontidão ficou em 2/5, com autor e data em cada marcação. Editei o número de pessoas para 9 e guardei equipamento e itinerário. Com 1 230 € vendidos, IVA de 23% e sinal de 300 €, o saldo ficou em 930 €. «Com fatura» deu 1 000 € sem IVA, e desmarcar deu 1 230 € sem IVA. Reativei a opção. A ficha também apresentou a tarefa ligada já concluída.
- **Funcionou com limite de cobertura.** Gravei `[TESTE] @Kimi confirmar menu.` e confirmei a persistência do texto e do autor. Hoje continuou com zero menções. A aplicação exclui o autor dos destinatários no código, ao passo que o protótipo inclui a própria pessoa na correspondência. Com um único utilizador, a entrega de menções a colegas ficou por verificar.
- **Alta · Sem remoção de dossiê.** Abrir o Dossiê #1 → Editar dados do dossiê. Existe fase «Cancelado», mas não há ação para apagar o registo, como existe na edição Comercial do protótipo. Também não encontrei edição ou remoção do próprio comentário.
- **Média · Escalas e checklist ausentes.** Abrir «Editar dados do dossiê». Há Chef responsável e caixas de texto para Equipamentos e Itinerário, mas não há Staff de cozinha, Staff de sala nem fornecedores do evento. Depois de gravar, o equipamento aparece como texto, sem caixas de verificação, e o itinerário fica como texto corrido. O protótipo permite atribuições e fornecedores, apresenta uma checklist e separa a hora da descrição no itinerário.
- **Diferenças de usabilidade.** O formulário e os painéis ficam na mesma página longa, sem os separadores Resumo, Operação, Tarefas, Comentários, Anexos, Comercial e Pós-evento do protótipo. O atalho «Mensagem ao cliente» não apareceu. O campo «Travel fee» está em inglês em ambas as versões.
- **Tempo.** Marcar portões, **5,6 s** e **6,5 s**. Guardar edição, **7,1 s**. Guardar valores, **6,3–7,3 s**. Reabrir a ficha pelo cliente, **4,4 s**.

## Anexos

- **Funcionou.** Em Anexos do evento, guardei `[TESTE] Link de menu` do tipo Menu. A lista mostrou o título e o endereço externo correto. «Retirar» limpou o teste e devolveu «Sem anexos».
- **Diferenças de usabilidade.** O protótipo deixa anexar a partir da ficha e lista os documentos num separador. A aplicação abre uma página própria e acrescenta uma opção de envio de ficheiros. O cenário só exercitou links.
- **Tempo.** Abrir, **1,9 s**. Guardar, **5,5 s**. Retirar, **5,1 s**.

## Tarefas

- **Funcionou.** Criei `[TESTE] Tarefa Atrasada` (09/12), `[TESTE] Tarefa Hoje` (10/12) e `[TESTE] Tarefa Ligada` (12/12), esta última associada ao Dossiê #1 e ao cliente. Concluí a ligada, que saiu de As minhas, apareceu em Concluídas e ficou assinalada na ficha do dossiê. Equipa mostrou as duas abertas de Kimi. Hoje distinguiu a atrasada da tarefa do dia.
- **Diferenças de usabilidade.** Equipa mostra o número de abertas, sem o total de atrasadas ou concluídas nos últimos sete dias do protótipo. A lista As minhas mostra a data, sem os indicadores de atraso e prazo do protótipo. O seletor de dossiê usa apenas «Dossiê #1».
- **Tempo.** Concluir uma tarefa, **5,9 s**. Abrir Equipa e Concluídas, cerca de **2,7 s** cada na primeira passagem.

## Custos e margens

- **Funcionou.** Lancei 120 € em Ingredientes, por pagar, e 80 € em Logística, pago, ambos no Dossiê #1. A vista do evento mostrou 200 € em custos, 120 € por pagar, 1 000 € de receita sem IVA e margem de 800 €. A aritmética corresponde a 80%.
- **Baixa · Formato do percentual.** Após lançar os dois custos com a faturação anterior, abrir Custos para o Dossiê #1. A margem surge como `80.0%`, com ponto decimal, enquanto Metas mostra percentagens como `0,0%`.
- **Diferenças de usabilidade.** A vista disponibiliza filtro por evento. O protótipo também filtra por fornecedor, categoria e estado e tem pesquisa. Para distinguir «Fornecedor cadastrado» e avulso, a aplicação apresenta dois campos, enquanto o protótipo revela o nome livre após escolher «Avulso».
- **Tempo.** Abrir a página, **1,5 s**. Guardar o segundo lançamento, **6,2 s**. O primeiro foi confirmado na lista, mas a medição não foi válida porque esperava a descrição que só aparece ao expandir a linha.

## Hoje

- **Funcionou.** Antes da limpeza, mostrou o evento de 20/12 com 9 pessoas, 2/5 portões e sinal recebido. Contabilizou uma tarefa atrasada, uma para hoje, um follow-up, uma data especial, um aniversário, uma ocorrência aberta e um parceiro a contactar. Carteira mostrou um cliente novo, Pipeline 1 000 € em aberto e 300 € ponderados e a meta mostrou 0 € de 2 000 € e 0 de 2 serviços.
- **Verificação dos indicadores.** Os resultados mensais ficaram a zero, conforme o critério de contabilizar serviços com data até hoje. A data do evento era futura, a dez dias do teste. Por isso ficou fora dos alertas de 7 dias e do pagamento pendente de eventos passados.
- **Diferença de usabilidade.** «Datas especiais nos próximos 7 dias» aponta para a ficha do cliente, onde a data especial não está disponível. A ausência de auto-menções está descrita na ficha do dossiê.
- **Tempo.** Em duas navegações completas, o evento DOMContentLoaded ocorreu aos **4,7 s** e **3,3 s**.

## Calendário

- **Funcionou.** Dezembro mostrou as tarefas abertas de 9 e 10/12 e o Dossiê #1 na célula de 20/12 e na Agenda do mês. A tarefa concluída ficou fora do calendário. Os itens renderizaram ligações para os registos.
- **Baixa · Navegação a 390 × 844.** Abrir o calendário em dezembro. A grelha mantém 700 px num contentor de 343 px, pelo que só parte da semana cabe sem deslocar horizontalmente. Títulos dos eventos e tarefas são truncados nas células. A página como um todo não teve overflow horizontal e a agenda manteve o evento legível.
- **Diferenças de usabilidade.** Falta o botão «Novo dossiê» no próprio calendário e o resumo da agenda não inclui chef, estado ou indicador de prontidão do protótipo. O cabeçalho renderizou «Dezembro De 2026».
- **Tempo.** Entrada medida até mês e agenda, **2,6 s**.

## Rotina

- **Funcionou.** Abriu com seis cadências e os totais do período. Hoje mostrou 0 de 5 feitas, igual à rotina diária. A verificação foi de leitura.
- **Diferenças de usabilidade.** O protótipo dá um atalho «Abrir» em cada item para a área correspondente e mostra barras de progresso. A versão publicada mostra os textos e os totais.
- **Tempo.** Abrir, **2,3 s**.

## Ocorrências

- **Funcionou.** Registei `[TESTE] Ocorrência Exemplo`, aberta, com gravidade baixa, cliente e Serviço #1. A lista apresentou os vínculos e Hoje passou a mostrar uma ocorrência por resolver. A remoção funcionou.
- **Diferenças de usabilidade.** Tipo e Gravidade são campos de texto com sugestões, ao passo que o protótipo usa seletores. A lista conserva filtros de estado e acrescenta filtro por cliente.
- **Tempo.** Abrir, **1,7 s**. Criar, **4,9 s**.

## Parceiros

- **Funcionou.** Criei `[TESTE] Parceiro Exemplo` com último contacto em 01/10. A lista classificou-o como Atrasado, com próximo contacto calculado para 31/10. Hoje mostrou «Parceiros por contactar». A remoção funcionou.
- **Diferenças de usabilidade.** O protótipo permite iniciar uma mensagem-modelo a partir do parceiro. Na versão publicada, o registo oferece atualização de contacto e consulta dos totais de leads e ganhos, sem o atalho de mensagem.
- **Tempo.** Abrir, **1,3 s**. Criar, **2,5 s**.

## Fornecedores

- **Funcionou.** Criei `[TESTE] Fornecedor Exemplo` na categoria Ingredientes. A lista apresentou os totais zero esperados para um fornecedor sem custos associados. A remoção funcionou.
- **Diferenças de usabilidade.** Dentro do fornecedor, «Ver custos» aponta para Custos sem o filtro do fornecedor. O protótipo abre os seus custos já filtrados. O protótipo também permite associar fornecedores diretamente ao evento, opção ausente do formulário de dossiê publicado.
- **Tempo.** Abrir, **2,3 s**. Criar, **3,3 s**.

## Metas

- **Funcionou.** Guardei 2 000 € de faturação e 2 serviços para dezembro de 2026. A meta apareceu em Hoje, e o mês contabilizou um lead. Reabri Metas, limpei ambos os campos e confirmei que Hoje voltou a indicar «Sem meta definida este mês».
- **Diferenças de usabilidade.** Cada linha exige «Guardar». O protótipo guarda ao alterar e apresenta uma linha de totais anuais, ausente na tabela publicada. A interface permite esvaziar uma meta, mas não oferece eliminação do registo mensal.
- **Tempo.** Abrir, **1,1 s**. Guardar, **4,4 s**.

## Mensagens

- **Funcionou.** A lista apresentou sete modelos com texto e ações Copiar texto e Editar modelo. A verificação foi de leitura.
- **Diferenças de usabilidade.** O protótipo dispõe de um compositor, seleção de destinatário, preenchimento de variáveis com dados da ficha e atalhos de email e WhatsApp. A aplicação orienta a copiar e preencher os campos manualmente.
- **Tempo.** Abrir, **1,3 s**.

## Equipa e acessos

- **Funcionou.** A página abriu com uma conta ativa de Direção e «Adicionar pessoa». A verificação foi de leitura, sem alterações à conta.
- **Baixa · Localização.** A instrução «Cadastre cada pessoa» e a expressão «link de senha» são de português do Brasil.
- **Diferenças de usabilidade.** No protótipo, Equipa e acessos é uma secção das Definições. A aplicação tem uma página própria com fluxo de convite por link.
- **Tempo.** Abrir, **1,1 s**.

## Definições

- **Funcionou.** A página mostrou prazos, probabilidades por etapa e as listas configuráveis. A verificação foi de leitura.
- **Diferenças de usabilidade.** A aplicação reúne opções em caixas de texto de uma opção por linha e tem uma ação Guardar. O protótipo usa gravação imediata em vários campos e inclui Equipa e acessos na mesma página.
- **Tempo.** Abrir, **1,1 s**.

## Limpeza e estado final

Removi pela interface e confirmei o desaparecimento de `[TESTE] Data especial`, `[TESTE] Link de menu`, das três tarefas, dos dois custos (Ingredientes 120 € e Logística 80 €), de `[TESTE] Ocorrência Exemplo`, `[TESTE] Parceiro Exemplo` e `[TESTE] Fornecedor Exemplo`. Hoje voltou a indicar ausência de meta, e o Calendário e Concluídas deixaram de mostrar as tarefas.

| Ficou | Estado |
| --- | --- |
| `[TESTE] Família Exemplo`, K-0001 | Cliente VIP com aniversário, alergia e consentimento de teste. |
| `[TESTE] Lead Exemplo`, #1 | Proposta enviada, 1 000 €, follow-up em 10/12/2026. Continua a entrar nos indicadores comerciais. |
| `[TESTE] Dossiê Exemplo`, #1 | Confirmado para 20/12/2026 às 19:30, 9 pessoas, 2/5 portões, 1 230 € com fatura e sinal de 300 €. Continua em Hoje, no Calendário e no cliente. |
| `[TESTE] @Kimi confirmar menu.` | Comentário do Dossiê #1, sem ação de remoção na interface. |
| Meta de dezembro de 2026 | Ambos os campos ficaram vazios. A ação da aplicação guarda o registo mensal com valores nulos. |

Os tempos acima foram medidos entre a ação na interface e o estado esperado no DOM, exceto os carregamentos completos de Hoje. São observações deste percurso. A sessão permaneceu iniciada e os únicos dados alterados foram os criados para o teste.
