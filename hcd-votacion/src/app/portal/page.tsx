import type { Metadata } from "next";
import Link from "next/link";
import { ListaSesiones } from "@/components/ListaSesiones";
import { fecha, nombreSesion } from "@/lib/etiquetas";
import { supabaseServidor } from "@/lib/supabase/servidor";

export const metadata: Metadata = { title: "Portal público" };
export const dynamic = "force-dynamic";

export default async function Portal() {
  const sb = await supabaseServidor();
  const [{ data: cuerpo }, { data: sesiones }, { count: expedientes }, { count: votaciones }] = await Promise.all([
    sb.from("cuerpo").select("nombre, localidad").maybeSingle(),
    sb.from("sesiones").select("id, numero, tipo, periodo, fecha, estado, titulo").order("fecha", { ascending: false }).limit(12),
    sb.from("expedientes").select("id", { count: "exact", head: true }),
    sb.from("votaciones").select("id", { count: "exact", head: true }).eq("estado", "cerrada"),
  ]);
  const todas = sesiones ?? [];
  const enVivo = todas.filter((s) => s.estado === "abierta" || s.estado === "cuarto_intermedio");
  const proximas = todas.filter((s) => s.estado === "convocada");
  const pasadas = todas.filter((s) => s.estado === "levantada");
  return (
    <div className="space-y-10">
      <section>
        <h1 className="text-3xl font-semibold tracking-[-0.025em] text-balance md:text-4xl">{cuerpo?.nombre}</h1>
        <p className="mt-2 max-w-2xl text-texto-2">
          Seguí las sesiones en vivo, consultá cómo votó cada concejal y buscá cualquier expediente tratado.
        </p>
        <div className="mt-5 flex flex-wrap gap-6 text-sm text-texto-2">
          <span><b className="text-xl text-texto tabular-nums">{expedientes ?? 0}</b> expedientes</span>
          <span><b className="text-xl text-texto tabular-nums">{votaciones ?? 0}</b> votaciones registradas</span>
        </div>
      </section>

      {enVivo.map((s) => (
        <Link key={s.id} href={`/portal/sesiones/${s.id}`} className="presionable block rounded-2xl bg-tinta-950 p-6 text-white shadow-xl shadow-tinta-950/10">
          <span className="flex items-center gap-2 text-xs font-semibold tracking-[0.12em] text-red-300 uppercase">
            <span className="punto-vivo size-2 rounded-full bg-negativo" /> En vivo ahora
          </span>
          <span className="mt-2 block text-2xl font-semibold tracking-[-0.02em]">{nombreSesion(s)}</span>
          <span className="mt-1 block text-tinta-200">{s.titulo || fecha(s.fecha)} · Ver asistencia, votaciones y resultados en tiempo real →</span>
        </Link>
      ))}

      {proximas.length > 0 && <Lista titulo="Próximas sesiones" sesiones={proximas} />}
      <Lista titulo="Sesiones recientes" sesiones={pasadas} vacio="Todavía no hay sesiones finalizadas." />
      <p><Link href="/portal/sesiones" className="text-sm font-semibold text-acento">Ver todas las sesiones →</Link></p>
    </div>
  );
}

function Lista({ titulo, sesiones, vacio }: { titulo: string; sesiones: { id: string; numero: number; tipo: string; periodo: number; fecha: string; estado: string; titulo: string }[]; vacio?: string }) {
  return (
    <section>
      <h2 className="titulo-seccion mb-3">{titulo}</h2>
      {sesiones.length === 0 ? <p className="text-sm text-texto-2">{vacio}</p> : <ListaSesiones sesiones={sesiones} />}
    </section>
  );
}
