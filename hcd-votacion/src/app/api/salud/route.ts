export const dynamic = "force-dynamic";

/** Para el healthcheck del contenedor. */
export function GET() {
  return Response.json({ ok: true, hora: new Date().toISOString() });
}
