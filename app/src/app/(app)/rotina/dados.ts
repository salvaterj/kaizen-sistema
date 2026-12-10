export const ROTINA = [
  ["r1", "Diário", "Início do dia · 5 min", "Abrir o Painel e ver o que está a vermelho", "/"],
  ["r2", "Diário", "15 min", "Responder a leads e pedidos novos (< 24 h)", "/pipeline"],
  ["r3", "Diário", "10 min", "Enviar propostas e orçamentos pendentes", "/pipeline"],
  ["r4", "Diário", "10 min", "Follow-ups atrasados e de hoje; marcar a próxima data", "/pipeline"],
  ["r5", "Diário", "Fim do dia · 5 min", "Registar notas de contactos e detalhes para o próximo serviço", "/clientes"],
  ["r6", "Por serviço", "Véspera · 20 min", "Briefing à equipa a partir da ficha do cliente", "/clientes"],
  ["r7", "Por serviço", "Dia seguinte · 15 min", "Preencher o relatório do serviço", "/dossies"],
  ["r8", "Por serviço", "Se correu algo mal · 10 min", "Registar e tratar a ocorrência", "/ocorrencias"],
  ["r9", "Semanal", "Sexta, manhã · 20 min", "Rever o pipeline: etapas, valores, follow-ups", "/pipeline"],
  ["r10", "Semanal", "15 min", "Datas a preparar: decidir mimo, presente ou proposta", "/datas"],
  ["r11", "Semanal", "20 min", "Contactar 2–3 parceiros", "/parceiros"],
  ["r12", "Semanal", "15 min", "Criar 2 oportunidades novas", "/pipeline"],
  ["r13", "Semanal", "10 min", "Fechar ocorrências abertas", "/ocorrencias"],
  ["r14", "Mensal", "1.º dia útil · 30 min", "Rever os resultados face às metas", "/metas"],
  ["r15", "Mensal", "30 min", "Clientes em risco e inativos: plano de reativação", "/clientes"],
  ["r16", "Mensal", "20 min", "Ler feedback e satisfação: 1 melhoria para a equipa", "/dossies"],
  ["r17", "Mensal", "20 min", "Acertar dados com o CRM do parceiro", "/clientes"],
  ["r18", "Trimestral", "Início do trimestre · 2 h", "Campanhas e revisão dos objetivos", "/metas"],
  ["r19", "Trimestral", "1 h", "Que parceiros e tipos de serviço rendem mais", "/parceiros"],
  ["r20", "Anual", "Out–Nov · 1 dia", "Plano comercial, orçamento e metas do ano seguinte", "/metas"],
  ["r21", "Anual", "Jan–Mar · 1 dia", "Planear os eventos de relacionamento de junho", "/relacionamento"],
] as const;

export function periodo(frequencia: string, agora = new Date()): string | null {
  const hoje = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Lisbon",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(agora);
  const data = new Date(`${hoje}T00:00:00Z`);

  switch (frequencia) {
    case "Diário":
      return hoje;
    case "Semanal":
      data.setUTCDate(data.getUTCDate() - (data.getUTCDay() + 6) % 7);
      return `W${data.toISOString().slice(0, 10)}`;
    case "Mensal":
      return hoje.slice(0, 7);
    case "Trimestral":
      return `${data.getUTCFullYear()}-Q${Math.floor(data.getUTCMonth() / 3) + 1}`;
    case "Anual":
      return hoje.slice(0, 4);
    default:
      return null;
  }
}
