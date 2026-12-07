import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { supabaseServidor } from "@/lib/supabase/servidor";
import { Consola } from "./Consola";

export const metadata: Metadata = { title: "Conducción de la sesión" };

export default async function Pagina({ params }: PageProps<"/presidencia/sesiones/[id]">) {
  const { id } = await params;
  const sb = await supabaseServidor();
  const { data } = await sb.from("sesiones").select("id").eq("id", id).maybeSingle();
  if (!data) notFound();
  return <Consola sesionId={id} />;
}
