import type { Metadata } from "next";
import { Encabezado } from "@/components/Panel";
import { supabaseServidor } from "@/lib/supabase/servidor";
import { EditorCuerpo } from "./EditorCuerpo";

export const metadata: Metadata = { title: "Concejales y bloques" };

export default async function PaginaCuerpo() {
  const sb = await supabaseServidor();
  const [{ data: bloques }, { data: interbloques }, { data: miembros }] = await Promise.all([
    sb.from("bloques").select("*").order("orden").order("nombre"),
    sb.from("interbloques").select("*").order("nombre"),
    sb.from("miembros").select("*").order("apellido").order("nombre"),
  ]);
  const activos = (miembros ?? []).filter((m) => m.activo).length;
  return (
    <>
      <Encabezado
        titulo="Concejales y bloques"
        bajada={`${activos} miembros activos en ${bloques?.length ?? 0} bloques. La composición se puede cambiar antes de cada sesión.`}
      />
      <EditorCuerpo bloques={bloques ?? []} interbloques={interbloques ?? []} miembros={miembros ?? []} />
    </>
  );
}
