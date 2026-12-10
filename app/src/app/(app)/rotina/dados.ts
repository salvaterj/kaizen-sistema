export const ROTINA = [
  ["r1","Diário","Início do dia · 5 min","Abrir o Painel e ver o que está a vermelho"],
  ["r2","Diário","15 min","Responder a leads e pedidos novos (< 24 h)"],
  ["r3","Diário","10 min","Enviar propostas e orçamentos pendentes"],
  ["r4","Diário","10 min","Follow-ups atrasados e de hoje; marcar a próxima data"],
  ["r5","Diário","Fim do dia · 5 min","Registar notas de contactos e detalhes para o próximo serviço"],
  ["r6","Por serviço","Véspera · 20 min","Briefing à equipa a partir da Ficha do cliente"],
  ["r7","Por serviço","Dia seguinte · 15 min","Preencher o report do serviço"],
  ["r8","Por serviço","Se correu algo mal · 10 min","Registar e tratar a ocorrência"],
  ["r9","Semanal","Sexta, manhã · 20 min","Rever o pipeline: etapas, valores, follow-ups"],
  ["r10","Semanal","15 min","Datas a preparar: decidir mimo, presente ou proposta"],
  ["r11","Semanal","20 min","Contactar 2–3 parceiros"],
  ["r12","Semanal","15 min","Criar 2 oportunidades novas"],
  ["r13","Semanal","10 min","Fechar ocorrências abertas"],
  ["r14","Mensal","1.º dia útil · 30 min","Real vs meta: faturação, margem, conversão"],
  ["r15","Mensal","30 min","Clientes em risco e inativos: plano de reativação"],
  ["r16","Mensal","20 min","Ler feedback e satisfação: 1 melhoria para a equipa"],
  ["r17","Mensal","20 min","Acertar dados com o CRM do parceiro"],
  ["r18","Trimestral","Início do trimestre · 2 h","Campanhas e revisão dos objetivos"],
  ["r19","Trimestral","1 h","Que parceiros e tipos de serviço rendem mais"],
  ["r20","Anual","Out–Nov · 1 dia","Plano comercial, orçamento e metas do ano seguinte"],
  ["r21","Anual","Jan–Mar · 1 dia","Planear os eventos de relacionamento de junho"],
] as const;
export function periodo(f: string, agora = new Date()): string | null {
  const hoje = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Lisbon", year: "numeric", month: "2-digit", day: "2-digit" }).format(agora);
  const [ano, mes, dia] = hoje.split("-").map(Number) as [number,number,number];
  if (f === "Diário") return hoje;
  if (f === "Semanal") { const d = new Date(Date.UTC(ano,mes-1,dia)); d.setUTCDate(d.getUTCDate() - (d.getUTCDay()+6)%7); return `W${d.toISOString().slice(0,10)}`; }
  if (f === "Mensal") return hoje.slice(0,7);
  if (f === "Trimestral") return `${ano}-Q${Math.ceil(mes/3)}`;
  if (f === "Anual") return String(ano);
  return null;
}
