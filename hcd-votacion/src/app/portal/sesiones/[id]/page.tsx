import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { nombreSesion } from "@/lib/etiquetas";
import { supabaseServidor } from "@/lib/supabase/servidor";
import { SesionPublica } from "./SesionPublica";

export async function generateMetadata({ params }: PageProps<"/portal/sesiones/[id]">): Promise<Metadata> {
  const { id } = await params;
  const sb = await supabaseServidor();
  const { data } = await sb.from("sesiones").select("numero, tipo, periodo").eq("id", id).maybeSingle();
  return { title: data ? nombreSesion(data) : "Sesión" };
}

export default async function Pagina({ params }: PageProps<"/portal/sesiones/[id]">) {
  const { id } = await params;
  const sb = await supabaseServidor();
  const { data } = await sb.from("sesiones").select("id").eq("id", id).maybeSingle();
  if (!data) notFound();
  return <SesionPublica sesionId={id} />;
}
