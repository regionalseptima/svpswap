import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { TarjetaResultado } from "@/components/envivo/Resultado";
import { ESTADO_ITEM, TIPO_DESPACHO, TIPO_EXPEDIENTE, fecha, nombreSesion } from "@/lib/etiquetas";
import type { Resultado } from "@/lib/reglamento";
import { supabaseServidor } from "@/lib/supabase/servidor";

export const metadata: Metadata = { title: "Expediente" };

export default async function Pagina({ params }: PageProps<"/portal/expedientes/[id]">) {
  const { id } = await params;
  const sb = await supabaseServidor();
  const { data: e } = await sb
    .from("expedientes")
    .select("*, comision:comisiones(nombre), bloque:bloques(nombre, color), despachos(id, tipo, texto, fecha, comision:comisiones(nombre)), articulos(id, numero, texto)")
    .eq("id", id)
    .maybeSingle();
  if (!e) notFound();
  const { data: tratamientos } = await sb
    .from("od_items")
    .select("id, estado, sesion:sesiones!inner(id, numero, tipo, periodo, fecha), votaciones(id, numero, titulo, modalidad, estado, resultado)")
    .eq("expediente_id", id);
  const articulos = [...(e.articulos ?? [])].sort((a, b) => a.numero - b.numero);
  return (
    <div className="space-y-8">
      <header>
        <Link href="/portal/expedientes" className="text-xs font-semibold text-acento">← Expedientes</Link>
        <p className="mt-2 font-mono text-2xl font-semibold">{e.numero}</p>
        <h1 className="mt-1 text-xl leading-snug font-semibold text-balance">{e.caratula}</h1>
        <p className="mt-2 text-sm text-texto-2">
          {TIPO_EXPEDIENTE[e.tipo]} · ingresó el {fecha(e.fecha_ingreso)}
          {e.autor && ` · ${e.autor}`}
          {e.bloque && ` (${e.bloque.nombre})`}
          {e.comision && ` · Comisión: ${e.comision.nombre}`}
        </p>
      </header>

      <section>
        <h2 className="titulo-seccion mb-3">Tratamiento en sesión</h2>
        {(tratamientos ?? []).length === 0 && <p className="text-sm text-texto-2">Todavía no se trató en ninguna sesión.</p>}
        <div className="space-y-5">
          {(tratamientos ?? []).map((t) => (
            <div key={t.id} className="space-y-3">
              <p className="text-sm">
                <Link href={`/portal/sesiones/${t.sesion.id}`} className="font-semibold text-acento hover:underline">{nombreSesion(t.sesion)}</Link>
                <span className="text-texto-2"> · {fecha(t.sesion.fecha)} · {ESTADO_ITEM[t.estado]}</span>
              </p>
              {(t.votaciones ?? [])
                .filter((v) => v.estado === "cerrada" && v.resultado)
                .sort((a, b) => a.numero - b.numero)
                .map((v) => (
                  <div key={v.id}>
                    <p className="mb-1.5 text-sm text-texto-2">Votación {v.numero}: {v.titulo}</p>
                    <TarjetaResultado resultado={v.resultado as unknown as Resultado} />
                  </div>
                ))}
            </div>
          ))}
        </div>
      </section>

      {(e.despachos ?? []).length > 0 && (
        <section>
          <h2 className="titulo-seccion mb-3">Despachos de comisión</h2>
          <ul className="space-y-3">
            {e.despachos.map((d) => (
              <li key={d.id} className="tarjeta p-4">
                <p className="text-sm font-semibold">Despacho de {TIPO_DESPACHO[d.tipo].toLowerCase()}{d.comision ? ` · ${d.comision.nombre}` : ""} · {fecha(d.fecha)}</p>
                <p className="mt-1 text-sm whitespace-pre-line text-texto-2">{d.texto}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      {articulos.length > 0 && (
        <section>
          <h2 className="titulo-seccion mb-3">Articulado</h2>
          <ol className="tarjeta divide-y divide-linea">
            {articulos.map((a) => (
              <li key={a.id} className="px-4 py-3 text-sm"><b>Artículo {a.numero}.º</b> — {a.texto}</li>
            ))}
          </ol>
        </section>
      )}
    </div>
  );
}
