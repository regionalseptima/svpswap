import type { Metadata } from "next";
import { Encabezado } from "@/components/Panel";
import { supabaseServidor } from "@/lib/supabase/servidor";
import { ListaComisiones } from "./ListaComisiones";

export const metadata: Metadata = { title: "Comisiones" };

export default async function PaginaComisiones() {
  const sb = await supabaseServidor();
  const { data } = await sb.from("comisiones").select("*").order("nombre");
  return (
    <>
      <Encabezado titulo="Comisiones" bajada="Comisiones internas que dictaminan sobre los expedientes." />
      <ListaComisiones comisiones={data ?? []} />
    </>
  );
}
