import type { Metadata, Viewport } from "next";
import { exigirRol } from "@/lib/auth/sesion";
import { supabaseServidor } from "@/lib/supabase/servidor";
import { AppConcejal } from "./AppConcejal";

export const metadata: Metadata = { title: "Mi banca" };
export const viewport: Viewport = { themeColor: "#0d1424", width: "device-width", initialScale: 1, viewportFit: "cover" };

export default async function Pagina() {
  const u = await exigirRol("concejal");
  const sb = await supabaseServidor();
  // Sesiones donde integra el padrón: primero la que está en curso, si no la próxima convocada.
  const { data } = await sb
    .from("sesion_padron")
    .select("sesion:sesiones!inner(id, estado, fecha, numero, tipo, periodo)")
    .eq("miembro_id", u.miembroId ?? "")
    .neq("sesion.estado", "levantada");
  const sesiones = (data ?? []).map((x) => x.sesion).filter(Boolean) as { id: string; estado: string; fecha: string }[];
  const peso = (e: string) => (e === "abierta" ? 0 : e === "cuarto_intermedio" ? 1 : 2);
  sesiones.sort((a, b) => peso(a.estado) - peso(b.estado) || a.fecha.localeCompare(b.fecha));
  const { data: miembro } = await sb.from("miembros").select("id, nombre, apellido, foto_url, bloque:bloques(nombre, color)").eq("id", u.miembroId ?? "").maybeSingle();

  return (
    <AppConcejal
      sesionId={sesiones[0]?.id ?? null}
      miembro={{
        id: u.miembroId ?? "",
        nombre: miembro ? `${miembro.nombre} ${miembro.apellido}` : u.nombre,
        foto: miembro?.foto_url ?? null,
        bloque: miembro?.bloque?.nombre ?? null,
        color: miembro?.bloque?.color ?? null,
      }}
    />
  );
}
