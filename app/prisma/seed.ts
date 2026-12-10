/**
 * Seed da KAI ZEN — `npx prisma db seed`
 *
 * Base (sempre, idempotente — seguro em produção):
 *   listas, parâmetros, modelos de mensagem e a equipa.
 * Demonstração (só se SEED_DEMO=1, e só numa base sem dossiês):
 *   Família Andrade, Paty, estadia em Comporta… (seed() e seedV3() do protótipo).
 *
 * Emails da equipa: SEED_EMAILS="bruno:bruno@dominio.pt,kimi:kimi@dominio.pt,…"
 * Quem não estiver em SEED_EMAILS fica com <nome>@kaizen.test (não recebe email;
 * corrigir depois em Definições).
 * SEED_ADMIN_EMAIL: cria também um acesso DIRECAO para o desenvolvimento (Octanis).
 */
import { PrismaClient, type Papel } from "@prisma/client";

const db = new PrismaClient();

// ---------- base ----------

const LISTAS: Record<string, string[]> = {
  nivel: ["VIP", "Regular", "Novo", "Ocasional"],
  origem: ["Direto", "Parceiro", "Recomendação", "Evento de relacionamento", "Redes sociais", "Site", "Outro"],
  tipoServico: ["Jantar privado", "Almoço privado", "Aniversário", "Evento de empresa", "Celebração / casamento", "Estadia (chef residente)", "Aula / showcooking", "Outro"],
  deQuem: ["Pessoal", "Cônjuge", "Filho(a)", "Empresa", "Animal doméstico", "Outro"],
  tipoParceiro: ["Assistente pessoal", "Concierge", "Villa manager", "Intermediário", "ONG", "Chef", "Fornecedor / profissional", "Outro"],
  tipoOc: ["Reclamação", "Situação delicada", "Sugestão / elogio"],
  gravidade: ["Baixa", "Média", "Alta"],
  tipoConvidado: ["Cliente", "Parceiro", "Chef / profissional", "Imprensa", "Outro"],
  meioContato: ["WhatsApp", "Instagram", "Indicação", "Site", "Email", "Telefone", "Parceiro", "Outro"],
  horario: ["Pequeno-almoço", "Brunch", "Almoço", "Jantar", "Cocktail", "Dia inteiro"],
  lingua: ["Português", "Inglês", "Francês", "Espanhol", "Alemão", "Italiano", "Outra"],
  catCusto: ["Compras / alimentos", "Bebidas / vinhos", "Mão de obra extra", "Fornecedor externo", "Transporte", "Equipamento / aluguer", "Gasto da empresa", "Outro"],
  catFornecedor: ["Alimentos", "Bebidas", "Flores / decoração", "Staff / freelancer", "Transporte", "Equipamento", "Outro"],
};

const PARAMETROS: Record<string, string> = {
  ativoDias: "180",
  riscoDias: "365",
  alertaDias: "42",
  cadenciaParceiroDias: "30",
  prob_LEAD: "10",
  prob_PROPOSTA_ENVIADA: "30",
  prob_NEGOCIACAO: "60",
  prob_GANHO: "100",
  prob_PERDIDO: "0",
};

const MODELOS: [string, string][] = [
  ["Primeiro contacto (lead novo)", "Olá [Nome], muito obrigado pelo contacto. Para preparar uma proposta à vossa medida, pode dizer-me a data, o local, o número de pessoas e se há alguma restrição alimentar? Envio-lhe a proposta até [dia]."],
  ["Follow-up de proposta", "Olá [Nome], espero que esteja bem. Queria saber se teve oportunidade de ver a proposta para [evento]. Se quiser, ajustamos o menu ou o formato – estou disponível para uma chamada rápida."],
  ["Agradecimento + pedido de feedback (dia seguinte)", "Olá [Nome], obrigado por nos receberem ontem. Foi um prazer cozinhar para vocês. Como correu do vosso lado? Há algo que gostassem que fizéssemos de outra forma da próxima vez?"],
  ["Data especial (4–6 semanas antes)", "Olá [Nome], sei que o aniversário [do/da …] está a chegar. Se quiserem celebrar em casa, posso preparar uma proposta especial com [detalhe que sabemos que gostam]."],
  ["Reativação (cliente em risco)", "Olá [Nome], há algum tempo que não cozinhamos para vocês e lembrámo-nos de [preferência]. Temos um novo conceito, [conceito], que acho que iam gostar. Querem que lhes envie a ideia?"],
  ["Parceiro – manter interessado", "Olá [Nome], espero que esteja tudo bem por aí. Queria partilhar consigo [novidade] e saber se tem algum cliente a planear um jantar ou evento nos próximos meses. Fico ao dispor para preparar uma proposta à medida."],
  ["Reclamação – primeira resposta", "Olá [Nome], obrigado por nos dizer. Lamento sinceramente que [situação] não tenha estado ao nível que esperavam. Já estou a tratar do assunto e volto a falar consigo até [dia] com uma solução."],
];

const EQUIPA: { chave: string; nome: string; funcao: string; papel: Papel }[] = [
  { chave: "bruno", nome: "Bruno", funcao: "Direção · Chef executivo", papel: "DIRECAO" },
  { chave: "kimi", nome: "Kimi", funcao: "Operação & RH", papel: "DIRECAO" },
  { chave: "julia", nome: "Júlia", funcao: "F&B", papel: "EQUIPA" },
  { chave: "ricardo", nome: "Ricardo", funcao: "Comercial", papel: "EQUIPA" },
  { chave: "gustavo", nome: "Gustavo", funcao: "Cozinha", papel: "EQUIPA" },
  { chave: "matheus", nome: "Matheus", funcao: "Sala", papel: "EQUIPA" },
];

function emailsDoAmbiente() {
  const map = new Map<string, string>();
  for (const par of (process.env.SEED_EMAILS ?? "").split(",")) {
    const [chave, email] = par.split(":").map((s) => s.trim());
    if (chave && email) map.set(chave.toLowerCase(), email.toLowerCase());
  }
  return map;
}

async function seedBase() {
  for (const [lista, valores] of Object.entries(LISTAS)) {
    for (const [ordem, valor] of valores.entries()) {
      await db.listaOpcao.upsert({
        where: { lista_valor: { lista, valor } },
        update: {},
        create: { lista, valor, ordem },
      });
    }
  }

  for (const [chave, valor] of Object.entries(PARAMETROS)) {
    await db.parametro.upsert({ where: { chave }, update: {}, create: { chave, valor } });
  }

  if ((await db.modeloMensagem.count()) === 0) {
    await db.modeloMensagem.createMany({
      data: MODELOS.map(([titulo, texto], ordem) => ({ titulo, texto, ordem })),
    });
  }

  const emails = emailsDoAmbiente();
  const ids: Record<string, string> = {};
  for (const m of EQUIPA) {
    const existente = await db.membro.findFirst({ where: { nome: m.nome } });
    const email = emails.get(m.chave) ?? `${m.chave}@kaizen.test`;
    const membro = existente
      ? emails.has(m.chave)
        ? await db.membro.update({ where: { id: existente.id }, data: { email } })
        : existente
      : await db.membro.create({ data: { nome: m.nome, email, funcao: m.funcao, papel: m.papel } });
    ids[m.chave] = membro.id;
  }

  const admin = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase();
  if (admin) {
    await db.membro.upsert({
      where: { email: admin },
      update: { papel: "DIRECAO", ativo: true },
      create: { nome: "Octanis (suporte)", email: admin, funcao: "Desenvolvimento", papel: "DIRECAO" },
    });
  }

  return ids;
}

// ---------- demonstração (protótipo: seed() + seedV3()) ----------

const d = (iso: string) => new Date(`${iso}T00:00:00Z`);

/** Data de hoje em Lisboa, ± n dias, como Date à meia-noite UTC (coluna @db.Date). */
function hojeMais(n: number) {
  const hoje = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Lisbon" }).format(new Date());
  const t = d(hoje);
  t.setUTCDate(t.getUTCDate() + n);
  return t;
}

async function seedDemo(m: Record<string, string>) {
  if ((await db.evento.count()) > 0) {
    console.log("· demo: já há dossiês, não mexo");
    return;
  }
  const membro = (k: string) => m[k]!;

  const parceiro = await db.parceiro.create({
    data: {
      nome: "Costa Terra Club",
      contacto: "Equipa comercial",
      tipo: "Intermediário",
      email: "sales@costaterraclub.com",
      zona: "Comporta",
      ultimoContacto: d("2026-11-01"),
      notas: "Enviar apresentação + convite para o convívio de junho",
    },
  });

  const andrade = await db.cliente.create({
    data: {
      codigo: "K-0001",
      nome: "Família Andrade",
      empresaFamilia: "Andrade",
      nivel: "VIP",
      idioma: "Português",
      cidadePais: "Lisboa / Portugal",
      telemovel: "+351 900 000 000",
      email: "exemplo@email.com",
      contactoPA: "Sofia (PA) – sofia@exemplo.com",
      morada: "Rua Exemplo 1, Lisboa",
      rgpd: true,
      rgpdData: d("2026-03-01"),
      origem: "Parceiro",
      recomendadoPor: "Costa Terra Club",
      parceiroOrigemId: parceiro.id,
      responsavelId: membro("ricardo"),
      familia: "Mulher (Rita), 2 filhos (8 e 12 anos)",
      aniversario: d("1978-06-09"),
      prefGastronomia: "Peixe grelhado, cozinha portuguesa de autor",
      alergias: "Rita sem glúten; filha alérgica a frutos secos",
      prefVinhos: "Brancos do Douro, champanhe ao aperitivo",
      prefAmbiente: "Jantar no exterior, mesa com flores do campo, música baixa",
      datas: {
        create: {
          deQuem: "Cônjuge",
          nome: "Rita",
          data: d("1980-03-22"),
          ideia: "Jantar surpresa em casa com o chef habitual",
        },
      },
    },
  });

  const paty = await db.cliente.create({
    data: {
      codigo: "K-0002",
      nome: "Paty",
      nivel: "Novo",
      idioma: "Inglês",
      cidadePais: "Carcavelos",
      origem: "Direto",
      responsavelId: membro("kimi"),
      prefVinhos: "Espumante; harmonização de vinhos",
    },
  });

  const silvia = await db.fornecedor.create({
    data: { nome: "Silvia", categoria: "Staff / freelancer", notas: "Fornecedora externa usada no evento Paty" },
  });
  const horta = await db.fornecedor.create({ data: { nome: "Horta do bairro", categoria: "Alimentos" } });

  const todosPortoes = {
    sinalRecebido: true,
    menuAprovado: true,
    grupoFeito: true,
    horarioAvisado: true,
    briefingDado: true,
  };

  // nº 1 — jantar Andrade (março)
  await db.evento.create({
    data: {
      clienteId: andrade.id,
      dataInicio: d("2026-03-14"),
      horario: "Jantar",
      endereco: "Casa – Lisboa",
      cidade: "Lisboa",
      ocasiao: "Jantar privado",
      pessoas: 6,
      menuVendido: "Menu de degustação 5 tempos\nVinhos: Alvarinho; Porto 20 anos",
      valorVendido: 1800,
      pagoFinal: true,
      ...todosPortoes,
      chefId: membro("bruno"),
      satisfacao: 4,
      feedback: "Gostaram muito, acharam a sobremesa doce demais",
      correuBem: "Pontualidade, apresentação",
      melhorar: "Sobremesa menos doce",
      notasProximo: "Rita prefere sobremesas com fruta",
      posServicoFeito: true,
      custos: {
        create: { data: d("2026-03-14"), categoria: "Outro", descricao: "Custo total do serviço (importado)", valor: 1050, pago: true },
      },
    },
  });

  // nº 2 — aniversário Andrade em Comporta (agosto)
  const aniversario = await db.evento.create({
    data: {
      clienteId: andrade.id,
      dataInicio: d("2026-08-15"),
      horario: "Jantar",
      endereco: "Villa 12, Comporta",
      cidade: "Comporta",
      ocasiao: "Aniversário",
      pessoas: 10,
      menuVendido: "Peixe grelhado, mariscada, bolo de laranja\nVinhos: Brancos do Douro, champanhe",
      valorVendido: 3500,
      pagoFinal: true,
      ...todosPortoes,
      chefId: membro("bruno"),
      satisfacao: 5,
      feedback: "Adoraram o peixe e o serviço",
      correuBem: "Ambiente no exterior, flores",
      melhorar: "Servir a sobremesa mais cedo (crianças)",
      notasProximo: "Crianças jantam às 19h30",
      posServicoFeito: true,
      custos: {
        create: { data: d("2026-08-15"), categoria: "Outro", descricao: "Custo total do serviço (importado)", valor: 2100, pago: true },
      },
    },
  });

  // nº 3 — almoço Paty (novembro): passou, sem pagamento final → "Pagamento pendente"
  const eventoPaty = await db.evento.create({
    data: {
      clienteId: paty.id,
      prospectouId: membro("kimi"),
      meioContato: "WhatsApp",
      dataInicio: d("2026-11-20"),
      horario: "Almoço",
      endereco: "Carcavelos",
      cidade: "Carcavelos",
      ocasiao: "Almoço privado",
      pessoas: 10,
      lingua: "Inglês",
      menuVendido: "Canapés + espumante\nMenu principal com harmonização de vinhos",
      valorVendido: 1405.5,
      ...todosPortoes,
      chefId: membro("julia"),
      equipamentos: "Mixer\nPanela",
      obsOperacao: "Flores roxas\nMatheus a confirmar folga",
      staffCozinha: { create: [{ membroId: membro("julia") }, { membroId: membro("gustavo") }] },
      staffSala: { create: [{ membroId: membro("kimi") }] },
      fornecedores: { create: [{ fornecedorId: silvia.id }] },
      anexos: { create: [{ nome: "Menu aprovado", tipo: "MENU" }, { nome: "Orçamento", tipo: "ORCAMENTO" }] },
      custos: {
        create: [
          { data: d("2026-11-20"), fornecedorId: silvia.id, categoria: "Fornecedor externo", descricao: "Apoio no evento", valor: 180, pago: true },
          { data: d("2026-11-19"), fornecedorId: horta.id, categoria: "Compras / alimentos", descricao: "Compras de legumes e ervas", valor: 320, pago: true },
          { data: d("2026-11-20"), categoria: "Mão de obra extra", descricao: "Extra Gustavo", valor: 120, pago: false },
        ],
      },
    },
  });

  // nº 4 — estadia em Comporta (dezembro): com fatura, portões em falta
  const estadia = await db.evento.create({
    data: {
      clienteId: andrade.id,
      prospectouId: membro("ricardo"),
      meioContato: "Parceiro",
      dataInicio: d("2026-12-14"),
      dataFim: d("2026-12-20"),
      horario: "Dia inteiro",
      endereco: "Villa 12",
      cidade: "Comporta",
      ocasiao: "Estadia (chef residente)",
      pessoas: 6,
      lingua: "Português",
      menuVendido: "Pequeno-almoço e jantar diários; menu de degustação na última noite",
      valorVendido: 9800,
      comFatura: true,
      taxaIva: 23,
      travelFee: 250,
      sinalRecebido: true,
      valorSinal: 4900,
      dataSinal: d("2026-11-28"),
      grupoFeito: true,
      chefId: membro("bruno"),
      equipamentos: "Termocirculador\nFacas\nLouça de degustação",
      obsFnb: "Sobremesas com fruta (Rita)",
      itinerario: "08:30 Pequeno-almoço\n13:00 Almoço leve\n20:00 Jantar",
      staffCozinha: { create: [{ membroId: membro("gustavo") }] },
      staffSala: { create: [{ membroId: membro("matheus") }] },
      fornecedores: { create: [{ fornecedorId: horta.id }] },
      anexos: { create: [{ nome: "Orçamento enviado", tipo: "ORCAMENTO" }] },
      portoes: {
        create: [
          { portao: "SINAL_RECEBIDO", marcado: true, membroId: membro("kimi"), em: new Date("2026-11-28T16:00:00Z") },
          { portao: "GRUPO_FEITO", marcado: true, membroId: membro("kimi"), em: new Date("2026-11-29T09:00:00Z") },
        ],
      },
      custos: {
        create: { data: d("2026-11-29"), fornecedorId: horta.id, categoria: "Compras / alimentos", descricao: "Pré-compra de legumes e ervas", valor: 600, pago: false },
      },
      comentarios: {
        create: {
          autorId: membro("kimi"),
          texto: "@Júlia consegues fechar o menu sem glúten para a Rita até sexta?",
          em: new Date("2026-11-30T10:15:00Z"),
          mencoes: { create: { membroId: membro("julia") } },
        },
      },
    },
  });

  // gasto da empresa (sem evento)
  await db.custo.create({
    data: { data: d("2026-11-30"), categoria: "Gasto da empresa", descricao: "Almoço de equipa", valor: 64, pago: true },
  });

  await db.tarefa.createMany({
    data: [
      { titulo: "Cobrar o saldo do evento Paty", responsavelId: membro("kimi"), vencimento: hojeMais(-1), eventoId: eventoPaty.id, clienteId: paty.id, criadoPorId: membro("bruno") },
      { titulo: "Fechar menu sem glúten da estadia", responsavelId: membro("julia"), vencimento: hojeMais(2), eventoId: estadia.id, clienteId: andrade.id, criadoPorId: membro("kimi") },
      { titulo: "Follow-up da proposta de aniversário da Rita", responsavelId: membro("ricardo"), vencimento: hojeMais(0), clienteId: andrade.id, criadoPorId: membro("ricardo") },
      { titulo: "Validar encargos e percentagens com a contabilista", responsavelId: membro("bruno"), vencimento: hojeMais(7), notas: "Segurança social, subsídios, provisões", criadoPorId: membro("kimi") },
      { titulo: "Escalar staff de sala para a estadia", responsavelId: membro("kimi"), vencimento: hojeMais(2), eventoId: estadia.id, criadoPorId: membro("kimi") },
    ],
  });

  await db.oportunidade.create({
    data: {
      entrada: d("2026-11-05"),
      clienteId: andrade.id,
      prospectouId: membro("ricardo"),
      origem: "Parceiro",
      parceiroId: parceiro.id,
      tipoEvento: "Aniversário",
      dataEvento: d("2027-03-22"),
      pessoas: 12,
      valor: 4200,
      etapa: "PROPOSTA_ENVIADA",
      followUp: d("2026-11-14"),
      notas: "Querem menu de degustação com vinhos",
    },
  });

  await db.ocorrencia.create({
    data: {
      data: d("2026-08-16"),
      clienteId: andrade.id,
      eventoId: aniversario.id,
      tipo: "Situação delicada",
      descricao: "Equipa chegou 20 min atrasada",
      gravidade: "Média",
      acao: "Pedido de desculpa + sobremesa extra",
      estado: "Resolvida",
      dataResolucao: d("2026-08-17"),
      licao: "Sair com 30 min de margem",
    },
  });

  await db.eventoRelacionamento.create({
    data: { nome: "Convívio no Pinheirinho (Six Senses)", notas: "DJ set e visita guiada ao Pinheirinho" },
  });
  await db.eventoRelacionamento.create({
    data: {
      nome: "Baile de angariação de fundos",
      notas: "Estimular novas contratações, gerar boca a boca, apresentar novos conceitos e experiências",
      convidados: {
        create: { tipo: "Cliente", clienteId: andrade.id, pessoas: 2, notas: "Sentar perto dos parceiros de Comporta" },
      },
    },
  });

  console.log("· demo: 2 clientes, 4 dossiês, 5 tarefas, custos, pipeline e ocorrência");
}

async function main() {
  const ids = await seedBase();
  console.log("· base: listas, parâmetros, modelos e equipa");
  if (process.env.SEED_DEMO === "1") await seedDemo(ids);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => void db.$disconnect());
