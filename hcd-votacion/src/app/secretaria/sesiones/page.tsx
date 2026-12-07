import type { Metadata } from "next";
import Link from "next/link";
import { Encabezado } from "@/components/Panel";
import { EstadoSesion } from "@/components/EstadoSesion";
import { TIPO_SESION, fecha } from "@/lib/etiquetas";
import { supabaseServidor } from "@/lib/supabase/servidor";
import { NuevaSesion } from "./NuevaSesion";

export const metadata: Metadata = { title: "Sesiones" };

export default async function PaginaSesiones() {
  const sb = await supabaseServidor();
  const { data: sesiones } = await sb
    .from("sesiones")
    .select("id, numero, periodo, tipo, titulo, fecha, estado, publica")
    .order("fecha", { ascending: false })
    .order("numero", { ascending: false });
  const sig = (sesiones ?? []).filter((s) => s.periodo === new Date().getFullYear()).reduce((m, s) => Math.max(m, s.numero), 0) + 1;
  return (
    <>
      <Encabezado titulo="Sesiones" bajada="Convocatorias, sesiones en curso y finalizadas." acciones={<NuevaSesion numeroSugerido={sig} />} />
      <div className="p-5 md:p-8">
        <ul className="tarjeta divide-y divide-linea">
          {(sesiones ?? []).map((s) => (
            <li key={s.id}>
              <Link href={`/secretaria/sesiones/${s.id}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-5 py-4 hover:bg-papel/60">
                <div className="w-28 shrink-0 text-sm text-texto-2">{fecha(s.fecha)}</div>
                <div className="min-w-0 flex-1">
                  <div className="font-semibold">
                    {TIPO_SESION[s.tipo]} N.º {s.numero}/{s.periodo}
                  </div>
                  {s.titulo && <div className="truncate text-sm text-texto-2">{s.titulo}</div>}
                </div>
                {!s.publica && <span className="text-xs text-texto-2">No pública</span>}
                <EstadoSesion estado={s.estado} />
              </Link>
            </li>
          ))}
          {!sesiones?.length && <li className="px-5 py-8 text-center text-texto-2">Todavía no hay sesiones.</li>}
        </ul>
      </div>
    </>
  );
}
