import "server-only";

import { env } from "~/env";

type Mensagem = { para: string; assunto: string; html: string; texto: string };

/**
 * Envia um email pelo canal configurado:
 * - RESEND_API_KEY → Resend (produção)
 * - sem chave      → escreve o link no terminal do `npm run dev`
 */
export async function enviarEmail(m: Mensagem) {
  if (env.RESEND_API_KEY) {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: env.EMAIL_FROM,
        to: m.para,
        subject: m.assunto,
        html: m.html,
        text: m.texto,
      }),
    });
    if (!res.ok) throw new Error(`Resend: ${res.status} ${await res.text()}`);
    return;
  }

  console.log(`\n[email] Para: ${m.para}\n[email] ${m.assunto}\n${m.texto}\n`);
}

export function emailEntrada(url: string) {
  const assunto = "Entrar no KAI ZEN";
  const texto = `Olá,\n\nPara entrar no sistema KAI ZEN, abra este link (válido durante 30 minutos):\n\n${url}\n\nSe não pediu este email, pode ignorá-lo.`;
  const html = `<!doctype html><html lang="pt-PT"><body style="margin:0;background:#F5F2EC;font-family:Helvetica,Arial,sans-serif;color:#0B2B3B">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:40px 16px">
<table role="presentation" width="100%" style="max-width:440px;background:#FFFFFF;border-radius:14px;padding:32px">
<tr><td style="font-family:Georgia,serif;font-size:22px;letter-spacing:.04em;padding-bottom:16px">KAI ZEN</td></tr>
<tr><td style="font-size:15px;line-height:1.5;padding-bottom:24px">Para entrar no sistema, carregue no botão. O link é válido durante 30 minutos.</td></tr>
<tr><td><a href="${url}" style="display:inline-block;background:#0B2B3B;color:#F4F0E8;text-decoration:none;padding:12px 22px;border-radius:10px;font-size:15px">Entrar</a></td></tr>
<tr><td style="font-size:13px;color:#5E6B72;padding-top:24px">Se não pediu este email, pode ignorá-lo.</td></tr>
</table></td></tr></table></body></html>`;
  return { assunto, texto, html };
}
