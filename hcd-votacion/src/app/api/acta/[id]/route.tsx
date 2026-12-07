import { renderToBuffer } from "@react-pdf/renderer";
import { ActaPdf } from "@/lib/actas/ActaPdf";
import { datosActa } from "@/lib/actas/datos";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, ctx: RouteContext<"/api/acta/[id]">) {
  const { id } = await ctx.params;
  const d = await datosActa(id);
  if (!d) return new Response("Sesión no encontrada", { status: 404 });
  const pdf = await renderToBuffer(<ActaPdf d={d} generada={new Date()} />);
  const archivo = `acta-${d.sesion.tipo}-${d.sesion.numero}-${d.sesion.periodo}.pdf`;
  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${archivo}"`,
      "Cache-Control": "no-store",
    },
  });
}
