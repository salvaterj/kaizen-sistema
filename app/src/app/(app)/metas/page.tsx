import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "~/server/auth";
import { db } from "~/server/db";
import { guardarMeta } from "./actions";

const eur = (n: number) => new Intl.NumberFormat("pt-PT", { style: "currency", currency: "EUR" }).format(n);
const pct = (a: number, b: number) => b ? `${(100*a/b).toFixed(1).replace(".", ",")}%` : "—";
export default async function Metas({ searchParams }: { searchParams: Promise<{ ano?: string; erro?: string; guardado?: string }> }) {
  const session = await auth();
  const membro = session?.user.membroId ? await db.membro.findUnique({ where: { id: session.user.membroId }, select: { ativo: true, papel: true } }) : null;
  if (!membro?.ativo) redirect("/entrar");
  if (membro.papel !== "DIRECAO") redirect("/");
  const p = await searchParams, atual = Number(new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Lisbon", year: "numeric" }).format(new Date()));
  const pedido = Number(p.ano), ano = Number.isInteger(pedido) && pedido >= 1900 && pedido <= 2100 ? pedido : atual;
  const inicio = new Date(Date.UTC(ano, 0, 1)), fim = new Date(Date.UTC(ano + 1, 0, 1));
  const hoje = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Lisbon", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  const [metas, eventos, oportunidades] = await Promise.all([
    db.meta.findMany({ where: { ano } }),
    db.evento.findMany({ where: { fase: "CONFIRMADO", dataInicio: { gte: inicio, lt: fim, lte: new Date(`${hoje}T00:00:00Z`) } }, select: { dataInicio: true, valorVendido: true, comFatura: true, taxaIva: true, satisfacao: true, custos: { select: { valor: true } } } }),
    db.oportunidade.findMany({ where: { entrada: { gte: inicio, lt: fim } }, select: { entrada: true, etapa: true } }),
  ]);
  const meses = Array.from({ length: 12 }, (_, i) => {
    const ev = eventos.filter(e => e.dataInicio.getUTCMonth() === i), ops = oportunidades.filter(o => o.entrada.getUTCMonth() === i), meta = metas.find(m => m.mes === i+1);
    const fat = ev.reduce((a,e) => a + Number(e.valorVendido ?? 0),0), base = ev.reduce((a,e) => a + Number(e.valorVendido ?? 0)/(e.comFatura ? 1 + Number(e.taxaIva)/100 : 1),0), custos = ev.reduce((a,e) => a + e.custos.reduce((s,c) => s + Number(c.valor),0),0);
    const sats = ev.flatMap(e => e.satisfacao != null ? [e.satisfacao] : []), ganhos = ops.filter(o => o.etapa === "GANHO").length, perdidos = ops.filter(o => o.etapa === "PERDIDO").length;
    return { meta, fat, base, margem: base-custos, n: ev.length, sat: sats.length ? (sats.reduce((a,b)=>a+b,0)/sats.length).toFixed(1) : "—", leads: ops.length, ganhos, perdidos, semCustos: ev.some(e => !e.custos.length) };
  });
  return <main className="mx-auto max-w-7xl px-5 py-8"><h1 className="text-3xl font-semibold">Metas e resultados</h1><p className="mt-2 text-stone-500">Metas mensais e resultados dos dossiês confirmados até hoje. Leads são contados pelo mês de entrada.</p><nav className="my-4 flex gap-4">{[atual-1,atual,atual+1].map(a => <Link key={a} href={`/metas?ano=${a}`} className={a===ano ? "font-bold" : "underline"}>{a}</Link>)}</nav>{p.erro && <p role="alert" className="text-red-700">Verifique os valores introduzidos.</p>}{p.guardado && <p className="text-green-700">Meta guardada.</p>}
  {meses.some(m => m.semCustos) && <p className="my-3 text-amber-800">Há serviços sem custos lançados; a margem apresentada pode estar sobrestimada.</p>}
  <div className="overflow-x-auto rounded border bg-white"><table className="w-full text-left text-sm"><thead><tr>{["Mês", "Meta faturação", "Faturação", "%", "Meta serviços", "Serviços", "Margem", "Satisfação", "Leads", "Ganhos", "Perdidos", "Conversão", ""].map(h=><th key={h} className="p-2">{h}</th>)}</tr></thead><tbody>{meses.map((m,i)=><tr key={i} className="border-t"><td className="p-2">{new Intl.DateTimeFormat("pt-PT",{month:"long",timeZone:"UTC"}).format(new Date(Date.UTC(ano,i,1)))}</td><td className="p-2"><input form={`meta-${i}`} aria-label={`Meta faturação mês ${i+1}`} name="faturacao" type="number" min="0" max="99999999.99" step="0.01" defaultValue={m.meta?.faturacao?.toString() ?? ""} className="w-28 border p-1" /></td><td className="p-2">{eur(m.fat)}</td><td className="p-2">{pct(m.fat,Number(m.meta?.faturacao ?? 0))}</td><td className="p-2"><input form={`meta-${i}`} aria-label={`Meta serviços mês ${i+1}`} name="nServicos" type="number" min="0" max="2147483647" step="1" defaultValue={m.meta?.nServicos ?? ""} className="w-20 border p-1" /></td><td className="p-2">{m.n}</td><td className="p-2">{eur(m.margem)} · {pct(m.margem,m.base)}</td><td className="p-2">{m.sat}</td><td className="p-2">{m.leads}</td><td className="p-2">{m.ganhos}</td><td className="p-2">{m.perdidos}</td><td className="p-2">{pct(m.ganhos,m.ganhos+m.perdidos)}</td><td className="p-2"><form id={`meta-${i}`} action={guardarMeta}><input type="hidden" name="ano" value={ano}/><input type="hidden" name="mes" value={i+1}/><button className="rounded bg-stone-900 px-3 py-1 text-white">Guardar</button></form></td></tr>)}</tbody></table></div></main>;
}
