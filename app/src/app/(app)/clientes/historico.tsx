import Link from "next/link";
import { estadoDossie, margemEvento } from "~/server/calc/evento";
import { num } from "~/server/calc/numero";
import { dataPt } from "../dossies/lib";
import { botaoSecundario, euros } from "./dados";
import { Dados, Vazio } from "./elementos";
import type { FichaCliente } from "./ficha";

type EventoFicha = FichaCliente["cliente"]["eventos"][number];

export function Evento({ evento, hoje, direcao }: { evento: EventoFicha; hoje: Date; direcao: boolean }) {
  const futuro = evento.fase === "CONFIRMADO" && evento.dataInicio > hoje;
  const concluido = evento.fase === "CONFIRMADO" && !futuro;
  const baixa = concluido && evento.satisfacao !== null && evento.satisfacao <= 3;
  const valor = direcao && evento.valorVendido != null
    ? margemEvento({ valorVendido: evento.valorVendido, comFatura: evento.comFatura ?? false, taxaIva: evento.taxaIva },
      evento.custos?.reduce((total, custo) => total + num(custo.valor), 0))
    : null;
  const equipa = [...new Set([...evento.staffCozinha, ...evento.staffSala].map(({ membro }) => membro.nome))];

  return (
    <details className="rounded-lg bg-surface shadow-elev">
      <summary className={`cursor-pointer rounded-lg px-4 py-3 ${baixa ? "bg-red-bg text-red" : ""}`}>
        <span className="ml-1 font-semibold">{evento.ocasiao || `Dossiê #${evento.numero}`}</span>
        <span className="ml-2 text-sm">{dataPt(evento.dataInicio)}{evento.dataFim && ` – ${dataPt(evento.dataFim)}`}</span>
        <span className="ml-2 cliente-tag">{futuro ? "Agendado" : estadoDossie(evento, hoje)}</span>
        {concluido && evento.satisfacao != null && (
          <span className={`ml-2 cliente-tag ${baixa ? "perigo" : "ok"}`} aria-label={`Satisfação ${evento.satisfacao} de 5`}>
            {evento.satisfacao}/5
          </span>
        )}
        <span className="mt-1 block text-sm text-muted">
          {[evento.cidade, evento.pessoas && `${evento.pessoas} pessoas`, evento.menuVendido].filter(Boolean).join(" · ")}
        </span>
      </summary>
      <div className="border-t border-line p-4">
        <Dados linhas={[
          ["Dossiê", `#${evento.numero}`],
          ["Chef", evento.chef?.nome],
          ["Equipa", equipa.length ? equipa.join(", ") : null],
          ["Menu", evento.menuVendido],
          ...(evento.restricoes ? [["Restrições", <span className="text-red">{evento.restricoes}</span>]] as const : []),
          ...(valor ? [
            ["Valor vendido", euros.format(num(evento.valorVendido))],
            ["Custos", euros.format(valor.custos)],
            ["Margem sem IVA", euros.format(valor.margem)],
          ] as [string, string][] : []),
          ...(concluido ? [
            ["Feedback", evento.feedback],
            ["Correu bem", evento.correuBem],
            ["A melhorar", evento.melhorar],
            ["Reclamação", evento.reclamacao ? "Sim" : null],
            ["Nota para o próximo", evento.notasProximo],
            ["Pós-serviço", evento.posServicoFeito ? "Feito" : <span className="cliente-tag perigo">Por fazer</span>],
          ] as [string, React.ReactNode][] : []),
        ]} />
        <Link href={`/dossies/${evento.id}`} className={`${botaoSecundario} mt-4`}>Abrir dossiê #{evento.numero}</Link>
      </div>
    </details>
  );
}

export function Eventos({ titulo, id, eventos, hoje, direcao }: {
  titulo: string;
  id: string;
  eventos: EventoFicha[];
  hoje: Date;
  direcao: boolean;
}) {
  return (
    <section id={id} className="mt-5">
      <h2 className="mb-3">{titulo}</h2>
      <div className="space-y-2">
        {eventos.length
          ? eventos.map((evento) => <Evento key={evento.id} evento={evento} hoje={hoje} direcao={direcao} />)
          : <div className="rounded-lg bg-surface p-4 shadow-elev"><Vazio>Ainda sem serviços realizados.</Vazio></div>}
      </div>
    </section>
  );
}
