import type { Metadata } from "next";
import Link from "next/link";
import { EstadoSesion } from "@/components/EstadoSesion";
import { Encabezado } from "@/components/Panel";
import { fecha, nombreSesion } from "@/lib/etiquetas";
import { supabaseServidor } from "@/lib/supabase/servidor";

export const metadata: Metadata = { title: "Presidencia" };

export default async function Pagina() {
  const sb = await supabaseServidor();
  const { data } = await sb.from("sesiones").select("id, numero, tipo, periodo, fecha, estado, titulo").order("fecha", { ascending: false }).limit(30);
  const sesiones = data ?? [];
  const activas = sesiones.filter((s) => s.estado !== "levantada");
  const pasadas = sesiones.filter((s) => s.estado === "levantada");
  return (
    <>
      <Encabezado titulo="Presidencia" bajada="Elegí la sesión que vas a conducir." />
      <div className="mx-auto max-w-3xl space-y-8 p-5 md:p-8">
        <Lista titulo="Para conducir" sesiones={activas} vacio="No hay sesiones convocadas. Secretaría las crea en su panel." />
        {pasadas.length > 0 && <Lista titulo="Finalizadas" sesiones={pasadas} />}
      </div>
    </>
  );
}

function Lista({ titulo, sesiones, vacio }: { titulo: string; sesiones: { id: string; numero: number; tipo: string; periodo: number; fecha: string; estado: string; titulo: string }[]; vacio?: string }) {
  return (
    <section>
      <h2 className="titulo-seccion mb-3">{titulo}</h2>
      {sesiones.length === 0 ? (
        <p className="text-sm text-texto-2">{vacio}</p>
      ) : (
        <ul className="tarjeta divide-y divide-linea overflow-hidden">
          {sesiones.map((s) => (
            <li key={s.id}>
              <Link href={`/presidencia/sesiones/${s.id}`} className="flex items-center justify-between gap-4 px-4 py-3.5 hover:bg-papel/70">
                <span className="min-w-0">
                  <span className="block font-semibold">{nombreSesion(s)}</span>
                  <span className="block truncate text-sm text-texto-2">{fecha(s.fecha)}{s.titulo ? ` · ${s.titulo}` : ""}</span>
                </span>
                <EstadoSesion estado={s.estado} />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
