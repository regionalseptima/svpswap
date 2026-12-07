import type { Metadata } from "next";
import Link from "next/link";
import { Encabezado } from "@/components/Panel";
import { TIPO_EXPEDIENTE, fecha } from "@/lib/etiquetas";
import { supabaseServidor } from "@/lib/supabase/servidor";
import { NuevoExpediente } from "./NuevoExpediente";

export const metadata: Metadata = { title: "Expedientes" };

export default async function PaginaExpedientes({ searchParams }: PageProps<"/secretaria/expedientes">) {
  const { q } = await searchParams;
  const busqueda = typeof q === "string" ? q.trim() : "";
  const sb = await supabaseServidor();
  let consulta = sb
    .from("expedientes")
    .select("id, numero, caratula, autor, tipo, fecha_ingreso, comision:comisiones(sigla, nombre), despachos(id)")
    .order("fecha_ingreso", { ascending: false })
    .limit(200);
  if (busqueda) {
    const s = busqueda.replace(/[%,()]/g, " ");
    consulta = consulta.or(`numero.ilike.%${s}%,caratula.ilike.%${s}%,autor.ilike.%${s}%`);
  }
  const [{ data: expedientes }, { data: bloques }, { data: comisiones }] = await Promise.all([
    consulta,
    sb.from("bloques").select("id, nombre").order("orden"),
    sb.from("comisiones").select("id, nombre, sigla").order("nombre"),
  ]);
  return (
    <>
      <Encabezado
        titulo="Expedientes"
        bajada="Proyectos con su carátula, autor, comisión de origen y despachos."
        acciones={<NuevoExpediente bloques={bloques ?? []} comisiones={comisiones ?? []} />}
      />
      <div className="p-5 md:p-8">
        <form className="mb-4 flex max-w-xl gap-2">
          <input name="q" defaultValue={busqueda} placeholder="Buscar por número, carátula o autor…" className="campo" />
          <button className="boton-secundario">Buscar</button>
        </form>
        <div className="tarjeta overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm">
            <thead className="border-b border-linea text-left text-xs text-texto-2 uppercase">
              <tr>
                <th className="px-4 py-2.5 font-semibold">Número</th>
                <th className="px-4 py-2.5 font-semibold">Carátula</th>
                <th className="px-4 py-2.5 font-semibold">Tipo</th>
                <th className="px-4 py-2.5 font-semibold">Comisión</th>
                <th className="px-4 py-2.5 font-semibold">Ingreso</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-linea">
              {(expedientes ?? []).map((e) => (
                <tr key={e.id} className="hover:bg-papel/60">
                  <td className="px-4 py-3 font-mono font-semibold whitespace-nowrap">
                    <Link href={`/secretaria/expedientes/${e.id}`} className="text-acento">{e.numero}</Link>
                  </td>
                  <td className="px-4 py-3">
                    <div className="line-clamp-2">{e.caratula}</div>
                    <div className="text-xs text-texto-2">{e.autor}{e.despachos.length ? ` · ${e.despachos.length} despacho${e.despachos.length > 1 ? "s" : ""}` : ""}</div>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">{TIPO_EXPEDIENTE[e.tipo]}</td>
                  <td className="px-4 py-3" title={e.comision?.nombre}>{e.comision?.sigla ?? "—"}</td>
                  <td className="px-4 py-3 whitespace-nowrap text-texto-2">{fecha(e.fecha_ingreso)}</td>
                </tr>
              ))}
              {!expedientes?.length && (
                <tr><td colSpan={5} className="px-4 py-8 text-center text-texto-2">No hay expedientes{busqueda ? " que coincidan" : ""}.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
