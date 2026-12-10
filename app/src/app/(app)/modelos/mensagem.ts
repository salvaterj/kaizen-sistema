export type Destinatario = {
  chave: string;
  nome: string;
  contacto?: string;
  preferencia?: string;
  evento?: string;
  dataEspecial?: string;
  telefone?: string;
  email?: string;
};

export function preencherMensagem(texto: string, destinatario: Destinatario | null) {
  if (!destinatario) return texto;
  const substituicoes: Record<string, string | undefined> = {
    Nome: destinatario.contacto || destinatario.nome,
    preferência: destinatario.preferencia,
    "detalhe que sabemos que gostam": destinatario.preferencia,
    evento: destinatario.evento,
    "do/da …": destinatario.dataEspecial,
  };

  return texto.replace(/\[([^\]]+)\]/g, (marcador, chave: string) =>
    Object.hasOwn(substituicoes, chave) ? substituicoes[chave] || marcador : marcador,
  );
}

export function numeroWhatsApp(telefone?: string) {
  if (!telefone || !/^\+?[\d\s().-]+$/.test(telefone)) return "";
  let numero = telefone.replace(/\D/g, "");
  if (numero.startsWith("00")) numero = numero.slice(2);
  else if (!telefone.startsWith("+") && /^[29]\d{8}$/.test(numero)) numero = `351${numero}`;
  return /^[1-9]\d{7,14}$/.test(numero) ? numero : "";
}
