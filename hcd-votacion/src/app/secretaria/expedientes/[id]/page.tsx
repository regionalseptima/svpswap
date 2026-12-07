import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Encabezado } from "@/components/Panel";
import { TIPO_EXPEDIENTE } from "@/lib/etiquetas";
import { supabaseServidor } from "@/lib/supabase/servidor";
import { EdicionExpediente } from "./EdicionExpediente";

export const metadata: Metadata = { title: "Expediente" };

export default async function PaginaExpediente({ params }: PageProps<"/secretaria/expedientes/[id]">) {
  const { id } = await params;
  const sb = await supabaseServidor();
  const { data: e } = await sb.from("expedientes").select("*").eq("id", id).maybeSingle();
  if (!e) notFound();
  const [{ data: despachos }, { data: articulos }, { data: bloques }, { data: comisiones }] = await Promise.all([
    sb.from("despachos").select("*, comision:comisiones(nombre)").eq("expediente_id", id).order("fecha"),
    sb.from("articulos").select("*").eq("expediente_id", id).order("numero"),
    sb.from("bloques").select("id, nombre").order("orden"),
    sb.from("comisiones").select("id, nombre").order("nombre"),
  ]);
  return (
    <>
      <Encabezado
        volver={{ href: "/secretaria/expedientes", etiqueta: "Expedientes" }}
        titulo={<span className="font-mono">{e.numero}</span>}
        bajada={`${TIPO_EXPEDIENTE[e.tipo]} · ${e.autor || "Sin autor"}`}
      />
      <EdicionExpediente
        expediente={e}
        despachos={(despachos ?? []) as never}
        articulos={articulos ?? []}
        bloques={bloques ?? []}
        comisiones={comisiones ?? []}
      />
    </>
  );
}
