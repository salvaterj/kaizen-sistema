export const grupos = [
  {
    titulo: "Identificação",
    campos: [
      ["nome", "Nome", "text"],
      ["empresaFamilia", "Empresa / família", "text"],
      ["nivel", "Nível", "nivel"],
      ["idioma", "Idioma", "lingua"],
      ["cidadePais", "Cidade / país", "text"],
    ],
  },
  {
    titulo: "Contactos",
    campos: [
      ["telemovel", "Telemóvel", "tel"],
      ["email", "Email", "email"],
      ["contactoPA", "Assistente / PA (nome, telefone e email)", "text", true],
      ["morada", "Morada para envio de mimos", "text", true],
      ["rgpd", "Consentimento RGPD", "checkbox"],
      ["nda", "NDA assinado", "checkbox"],
    ],
  },
  {
    titulo: "Relação",
    campos: [
      ["origem", "Origem", "origem"],
      ["recomendadoPor", "Recomendado por", "text"],
      ["parceiroOrigemId", "Parceiro de origem", "parceiros"],
      ["responsavelId", "Responsável", "equipa"],
      ["aniversario", "Aniversário do cliente", "date"],
    ],
  },
  {
    titulo: "Informações pessoais",
    campos: [
      ["trabalho", "Trabalho", "text"],
      ["hobbies", "Hobbies", "text"],
      ["infoPessoal", "Outras informações pessoais", "area", true],
      ["familia", "Família / acompanhantes habituais", "area", true],
    ],
  },
  {
    titulo: "Preferências",
    campos: [
      ["alergias", "Alergias e restrições", "area", true],
      ["prefGastronomia", "Gastronomia", "area"],
      ["prefVinhos", "Vinhos / bebidas", "area"],
      ["prefAmbiente", "Serviço / ambiente", "area", true],
    ],
  },
  {
    titulo: "Próximos passos",
    campos: [
      ["proximoContacto", "Próximo contacto", "date"],
      ["acaoPrevista", "Ação prevista", "text"],
      ["notas", "Notas", "area", true],
    ],
  },
] as const;

export type CampoCliente = (typeof grupos)[number]["campos"][number];
export const campos = grupos.flatMap(({ campos }): readonly CampoCliente[] => campos);

export type OrigemNovoCliente = { nome: string; oportunidade?: string };
