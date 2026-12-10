import type { Cliente } from "@prisma/client";
import Link from "next/link";
import { guardarCliente } from "./actions";
import { botao, campos, input } from "./dados";
export function Formulario({ cliente, erro }: { cliente?: Cliente; erro?: string }) {
  return <main className="mx-auto max-w-4xl px-4 py-10"><Link className="text-sm text-muted" href={cliente ? `/clientes/${cliente.id}` : "/clientes"}>← Voltar</Link><h1 className="mt-4 text-4xl">{cliente ? "Editar cliente" : "Novo cliente"}</h1>
    {erro && <p role="alert" className="mt-4 rounded-md bg-red-bg p-3 text-red">{erro === "dados" ? "Confira o nome, email e datas." : "Não foi possível guardar. Tente novamente."}</p>}
    <form action={guardarCliente} className="mt-6 rounded-lg bg-surface p-5 shadow-elev">{cliente && <input type="hidden" name="id" value={cliente.id} />}
      <div className="grid gap-4 sm:grid-cols-2">{campos.map(([key, label, type]) => {
        const value = cliente?.[key]; const initial = value instanceof Date ? value.toISOString().slice(0, 10) : value ?? "";
        return <label key={key} className={type === "area" ? "sm:col-span-2" : ""}>{label}{key === "nome" && " *"}{type === "area" ? <textarea className={input} name={key} maxLength={5000} defaultValue={initial} rows={3} /> : <input className={input} name={key} type={type} maxLength={type === "date" ? undefined : 5000} required={key === "nome"} defaultValue={initial} />}</label>;
      })}</div><div className="mt-5 flex flex-wrap gap-6"><label><input type="checkbox" name="rgpd" defaultChecked={cliente?.rgpd} /> Consentimento RGPD</label><label><input type="checkbox" name="nda" defaultChecked={cliente?.nda} /> NDA</label></div><button className={`mt-6 ${botao}`}>Guardar cliente</button></form></main>;
}
