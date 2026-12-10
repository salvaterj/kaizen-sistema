import { db } from "~/server/db";

export const dynamic = "force-dynamic";

/** Healthcheck do Docker e da monitorização: app + base de dados. */
export async function GET() {
  try {
    await db.$queryRaw`SELECT 1`;
    return Response.json({ ok: true });
  } catch {
    return Response.json({ ok: false }, { status: 503 });
  }
}
