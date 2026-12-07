import type { Metadata } from "next";
import Link from "next/link";
import { TIPO_EXPEDIENTE, fecha } from "@/lib/etiquetas";
import { supabaseServidor } from "@/lib/supabase/servidor";

export const metadata: Metadata = { title: "Expedientes" };

export default async function Pagina({ searchParams }: PageProps<"/portal/expedientes">) {
  const { q } = await searchParams;
  const texto = typeof q === "string" ? q.trim() : "";
  const sb = await supabaseServidor();
  let consulta = sb.from("expedientes").select("id, numero, caratula, autor, tipo, fecha_ingreso").order("fecha_ingreso", { ascending: false }).limit(100);
  if (texto) {
    const t = texto.replace(/[%,()]/g, " ");
    consulta = consulta.or(`numero.ilike.%${t}%,caratula.ilike.%${t}%,autor.ilike.%${t}%`);
  }
  const { data } = await consulta;
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold tracking-[-0.02em]">Expedientes</h1>
      <form className="flex gap-2">
        <input name="q" defaultValue={texto} placeholder="Número (1234-D-2026), tema o autor" className="campo max-w-md" />
        <button className="boton-primario">Buscar</button>
      </form>
      {(data ?? []).length === 0 ? (
        <p className="text-texto-2">No se encontraron expedientes.</p>
      ) : (
        <ul className="tarjeta divide-y divide-linea overflow-hidden">
          {(data ?? []).map((e) => (
            <li key={e.id}>
              <Link href={`/portal/expedientes/${e.id}`} className="block px-4 py-3 hover:bg-papel/70">
                <span className="flex flex-wrap items-baseline gap-x-3">
                  <span className="font-mono font-semibold">{e.numero}</span>
                  <span className="text-xs text-texto-2">{TIPO_EXPEDIENTE[e.tipo]} · {fecha(e.fecha_ingreso)}</span>
                </span>
                <span className="mt-0.5 block">{e.caratula}</span>
                {e.autor && <span className="block text-sm text-texto-2">{e.autor}</span>}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
