import Link from "next/link";
import { botaoSecundario } from "../clientes/dados";
import { marcarData } from "./actions";
import type { LinhaData } from "./recorrencia";

export function AlertaData({ alerta }: { alerta: LinhaData["alerta"] }) {
  if (!alerta) return <span className="text-muted">—</span>;
  const classe = alerta === "Urgente" ? "perigo" : alerta === "Preparar" ? "aviso" : "ok";
  return <span className={`cliente-tag ${classe}`}>{alerta}</span>;
}

export function AcoesData({ linha, cliente, filtro }: { linha: LinhaData; cliente?: string; filtro?: string }) {
  const contexto = { cliente, filtro };
  const params = new URLSearchParams({ editar: linha.id });
  if (cliente) params.set("cliente", cliente);
  if (filtro && filtro !== "todas") params.set("filtro", filtro);
  const marcar = marcarData.bind(null, {
    tipo: linha.tipo,
    id: linha.id,
    clienteId: linha.cliente.id,
    original: linha.data.getTime(),
    ano: linha.ano,
  }, !linha.feito, contexto);
  return (
    <div className="flex flex-wrap items-center gap-2">
      <form action={marcar}>
        <button className={botaoSecundario} aria-label={`${linha.feito ? "Desfazer" : "Marcar como feito"}: ${linha.nome}`}>
          {linha.feito ? "Desfazer" : "Feito"}
        </button>
      </form>
      {linha.tipo === "data" && <Link className={botaoSecundario} href={`/datas?${params}`} prefetch={false}>
        Editar<span className="sr-only"> {linha.nome}</span>
      </Link>}
    </div>
  );
}
