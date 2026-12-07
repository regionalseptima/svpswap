import type { Metadata } from "next";
import { ListaSesiones } from "@/components/ListaSesiones";
import { TIPO_SESION } from "@/lib/etiquetas";
import { supabaseServidor } from "@/lib/supabase/servidor";

export const metadata: Metadata = { title: "Sesiones" };

export default async function Pagina({ searchParams }: PageProps<"/portal/sesiones">) {
  const { anio, tipo } = await searchParams;
  const sb = await supabaseServidor();
  let q = sb.from("sesiones").select("id, numero, tipo, periodo, fecha, estado, titulo").order("fecha", { ascending: false }).limit(200);
  if (typeof anio === "string" && /^\d{4}$/.test(anio)) q = q.eq("periodo", Number(anio));
  if (typeof tipo === "string" && tipo in TIPO_SESION) q = q.eq("tipo", tipo as never);
  const { data } = await q;
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold tracking-[-0.02em]">Sesiones</h1>
      <form className="flex flex-wrap gap-2">
        <input name="anio" defaultValue={typeof anio === "string" ? anio : ""} placeholder="Año" inputMode="numeric" className="campo w-28" />
        <select name="tipo" defaultValue={typeof tipo === "string" ? tipo : ""} className="campo w-auto">
          <option value="">Todos los tipos</option>
          {Object.entries(TIPO_SESION).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <button className="boton-secundario">Filtrar</button>
      </form>
      {(data ?? []).length === 0 ? <p className="text-texto-2">No hay sesiones con esos filtros.</p> : <ListaSesiones sesiones={data ?? []} />}
    </div>
  );
}
