import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PuntoColor } from "@/components/Formulario";
import { MOTIVO, OPCION, fecha, nombreSesion } from "@/lib/etiquetas";
import type { Resultado } from "@/lib/reglamento";
import { supabaseServidor } from "@/lib/supabase/servidor";

export const metadata: Metadata = { title: "Concejal" };

const TONO: Record<string, string> = { afirmativo: "text-afirmativo", negativo: "text-negativo", abstencion: "text-[#7a4f0f]" };

export default async function Pagina({ params, searchParams }: PageProps<"/portal/concejales/[id]">) {
  const { id } = await params;
  const { q } = await searchParams;
  const texto = typeof q === "string" ? q.trim() : "";
  const sb = await supabaseServidor();
  const { data: m } = await sb.from("miembros").select("id, nombre, apellido, foto_url, bloque:bloques(nombre, color)").eq("id", id).maybeSingle();
  if (!m) notFound();
  let consulta = sb
    .from("votos_nominales")
    .select("opcion, computado, motivo, votacion:votaciones!inner(id, numero, titulo, cerrada_en, resultado, sesion:sesiones!inner(id, numero, tipo, periodo, fecha))")
    .eq("miembro_id", id)
    .order("votacion(cerrada_en)", { ascending: false })
    .limit(500);
  if (texto) consulta = consulta.ilike("votacion.titulo", `%${texto.replace(/[%,]/g, " ")}%`);
  const [{ data: votos }, { data: asistencia }] = await Promise.all([
    consulta,
    sb.from("asistencia").select("presente, sesion:sesiones!inner(estado)").eq("miembro_id", id).eq("sesion.estado", "levantada"),
  ]);
  const lista = votos ?? [];
  const cuenta = (o: string) => lista.filter((v) => v.computado && v.opcion === o).length;
  const sesiones = asistencia?.length ?? 0;
  const presentes = asistencia?.filter((a) => a.presente).length ?? 0;
  return (
    <div className="space-y-8">
      <header className="flex items-center gap-4">
        {m.foto_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={m.foto_url} alt="" className="size-16 rounded-full object-cover" />
        ) : (
          <span className="grid size-16 place-items-center rounded-full bg-papel-2 text-lg font-semibold text-texto-2">{m.nombre[0]}{m.apellido[0]}</span>
        )}
        <div>
          <Link href="/portal/concejales" className="text-xs font-semibold text-acento">← Concejales</Link>
          <h1 className="text-2xl font-semibold tracking-[-0.02em]">{m.nombre} {m.apellido}</h1>
          {m.bloque && <p className="flex items-center gap-2 text-texto-2"><PuntoColor color={m.bloque.color} /> {m.bloque.nombre}</p>}
        </div>
      </header>

      <dl className="grid grid-cols-2 gap-3 md:grid-cols-5">
        {[
          ["Asistencia", sesiones ? `${Math.round((presentes / sesiones) * 100)} %` : "—", sesiones ? `${presentes} de ${sesiones} sesiones` : "Sin sesiones finalizadas"],
          ["Votaciones", String(lista.length), "en las que integró el padrón"],
          ["Afirmativos", String(cuenta("afirmativo")), ""],
          ["Negativos", String(cuenta("negativo")), ""],
          ["Abstenciones", String(cuenta("abstencion")), ""],
        ].map(([t, v, d]) => (
          <div key={t} className="tarjeta p-4">
            <dt className="text-xs font-semibold tracking-wide text-texto-2 uppercase">{t}</dt>
            <dd className="mt-1 text-2xl font-semibold tabular-nums">{v}</dd>
            {d && <dd className="text-xs text-texto-2">{d}</dd>}
          </div>
        ))}
      </dl>

      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="titulo-seccion">Cómo votó</h2>
          <form className="flex gap-2">
            <input name="q" defaultValue={texto} placeholder="Buscar por tema o expediente" className="campo w-64" />
            <button className="boton-secundario">Buscar</button>
          </form>
        </div>
        {lista.length === 0 ? (
          <p className="text-sm text-texto-2">Sin votaciones registradas.</p>
        ) : (
          <div className="tarjeta overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead className="border-b border-linea text-left text-xs text-texto-2">
                <tr><th className="px-4 py-2">Fecha</th><th>Votación</th><th>Voto</th><th className="pr-4">Resultado</th></tr>
              </thead>
              <tbody className="divide-y divide-linea">
                {lista.map((v) => {
                  const r = v.votacion.resultado as unknown as Resultado | null;
                  return (
                    <tr key={v.votacion.id}>
                      <td className="px-4 py-2 whitespace-nowrap text-texto-2">{fecha(v.votacion.sesion.fecha)}</td>
                      <td className="py-2">
                        <Link href={`/portal/sesiones/${v.votacion.sesion.id}`} className="hover:underline">{v.votacion.titulo}</Link>
                        <span className="block text-xs text-texto-2">{nombreSesion(v.votacion.sesion)} · votación {v.votacion.numero}</span>
                      </td>
                      <td className={`font-semibold ${v.computado && v.opcion ? TONO[v.opcion] : "text-texto-2"}`}>
                        {v.computado && v.opcion ? OPCION[v.opcion] : v.motivo ? MOTIVO[v.motivo] : "—"}
                      </td>
                      <td className="pr-4 text-texto-2 capitalize">{r?.estado ?? "—"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
