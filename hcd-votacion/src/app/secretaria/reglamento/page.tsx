import type { Metadata } from "next";
import { Encabezado } from "@/components/Panel";
import { normalizarReglamento } from "@/lib/reglamento";
import { supabaseServidor } from "@/lib/supabase/servidor";
import { EditorReglamento } from "./EditorReglamento";

export const metadata: Metadata = { title: "Reglamento" };

export default async function PaginaReglamento() {
  const sb = await supabaseServidor();
  const { data } = await sb.from("cuerpo").select("reglamento, actualizado_en").eq("id", 1).single();
  return (
    <>
      <Encabezado
        titulo="Reglamento"
        bajada="Reglas que admiten variantes según el reglamento interno de cada Concejo. Se copian a cada sesión al convocarla y quedan fijas al abrirla."
      />
      <EditorReglamento inicial={normalizarReglamento(data?.reglamento)} />
    </>
  );
}
