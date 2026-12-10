import { guardarDossie } from "./actions";
import { data } from "./lib";
import type { Prisma } from "@prisma/client";
import { selecao } from "./lib";
type Evento = Prisma.EventoGetPayload<{ select: typeof selecao }>;
type Opcao = { id: string; nome: string };
const input = "mt-1 w-full rounded-md border border-[var(--line)] bg-[var(--surface)] px-3 py-2";
export function Formulario({ evento, clientes, membros }: { evento?: Evento; clientes: Opcao[]; membros: Opcao[] }) {
 const campo = (nome: keyof Evento, label: string, tipo = "text") => <label className="block text-sm">{label}<input className={input} name={nome} type={tipo} defaultValue={String(evento?.[nome] ?? "")} /></label>;
 const area = (nome: keyof Evento, label: string) => <label className="block text-sm md:col-span-2">{label}<textarea className={input} name={nome} rows={3} defaultValue={String(evento?.[nome] ?? "")} /></label>;
 const pessoa = (nome: "chefId" | "prospectouId", label: string) => <label className="block text-sm">{label}<select className={input} name={nome} defaultValue={evento?.[nome] ?? ""}><option value="">Não definido</option>{membros.map(m => <option key={m.id} value={m.id}>{m.nome}</option>)}</select></label>;
 return <form action={guardarDossie} className="grid gap-4 md:grid-cols-2">{evento && <input type="hidden" name="id" value={evento.id} />}
 <label className="block text-sm">Cliente *<select className={input} name="clienteId" required defaultValue={evento?.clienteId ?? ""}><option value="">Selecionar cliente</option>{clientes.map(c => <option key={c.id} value={c.id}>{c.nome}</option>)}</select></label>
 <label className="block text-sm">Fase<select className={input} name="fase" defaultValue={evento?.fase ?? "CONFIRMADO"}><option value="CONFIRMADO">Confirmado</option><option value="PRE_DOSSIE">Pré-dossiê</option><option value="CANCELADO">Cancelado</option></select></label>
 <label className="block text-sm">Data de início *<input className={input} type="date" name="dataInicio" required defaultValue={evento ? data(evento.dataInicio) : ""} /></label><label className="block text-sm">Data de fim<input className={input} type="date" name="dataFim" defaultValue={evento ? data(evento.dataFim) : ""} /></label>
 {campo("horario", "Período")}{campo("hora", "Hora", "time")}{campo("endereco", "Endereço")}{campo("cidade", "Cidade")}{campo("codigoPostal", "Código postal")}{campo("ocasiao", "Ocasião")}{campo("pessoas", "Pessoas", "number")}{campo("lingua", "Língua")}{campo("meioContato", "Meio de contacto")}{pessoa("prospectouId", "Quem prospectou")}{pessoa("chefId", "Chef responsável")}{area("menuVendido", "Menu vendido")}{area("restricoes", "Restrições do evento")}{area("equipamentos", "Equipamentos")}{area("obsFnb", "Observações de cozinha")}{area("itinerario", "Itinerário")}{area("obsOperacao", "Observações de operação")}
 <div className="md:col-span-2"><button className="rounded-md bg-primary px-5 py-3 text-on-primary" type="submit">Guardar dossiê</button></div></form>;
}
