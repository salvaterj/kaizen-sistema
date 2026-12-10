import { diasEntre } from "~/server/calc/numero";

export function proximaData(data: Date, hoje: Date) {
  const ocorre = (ano: number) => new Date(Date.UTC(ano, data.getUTCMonth(), data.getUTCDate()));
  const ano = hoje.getUTCFullYear();
  const atual = ocorre(ano);
  return atual < hoje ? ocorre(ano + 1) : atual;
}

type ClienteData = {
  id: string;
  nome: string;
  aniversario: Date | null;
  anivFeitoAno: number | null;
};
type DataCliente = {
  id: string;
  nome: string;
  deQuem: string;
  data: Date;
  ideia: string | null;
  feitoAno: number | null;
};

export function aniversario(cliente: ClienteData) {
  if (!cliente.aniversario) return [];
  return [{
    id: cliente.id,
    nome: cliente.nome,
    deQuem: "Aniversário do cliente",
    data: cliente.aniversario,
    ideia: null,
    feitoAno: cliente.anivFeitoAno,
    tipo: "aniversario" as const,
    cliente,
  }];
}

type OrigemData = DataCliente & { tipo: "data" | "aniversario"; cliente: Pick<ClienteData, "id" | "nome"> };

export function ordenarDatas(datas: OrigemData[], hoje: Date, prazo: number) {
  return datas.map((item) => {
    const proxima = proximaData(item.data, hoje);
    const ano = proxima.getUTCFullYear();
    const dias = diasEntre(proxima, hoje);
    const feito = item.feitoAno === ano;
    const alerta = feito ? "Feito" : dias <= 7 ? "Urgente" : dias <= prazo ? "Preparar" : null;
    return { ...item, proxima, ano, dias, feito, alerta };
  }).sort((a, b) => a.dias - b.dias || a.cliente.nome.localeCompare(b.cliente.nome, "pt-PT"));
}

export type LinhaData = ReturnType<typeof ordenarDatas>[number];
