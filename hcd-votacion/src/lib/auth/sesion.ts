import "server-only";
import { redirect } from "next/navigation";
import { supabaseServidor } from "@/lib/supabase/servidor";
import type { Database } from "@/lib/supabase/tipos-db";

export type Rol = Database["public"]["Enums"]["rol_usuario"];

export interface Usuario {
  id: string;
  rol: Rol | null;
  nombre: string;
  miembroId: string | null;
}

/** Usuario actual con su rol (o null si no hay sesión). */
export async function usuarioActual(): Promise<Usuario | null> {
  const supabase = await supabaseServidor();
  const { data } = await supabase.auth.getClaims();
  const id = data?.claims?.sub;
  if (!id) return null;
  const [{ data: perfil }, { data: miembro }] = await Promise.all([
    supabase.from("perfiles").select("rol, nombre_visible").eq("user_id", id).maybeSingle(),
    supabase.from("miembros").select("id, nombre, apellido").eq("user_id", id).maybeSingle(),
  ]);
  return {
    id,
    rol: perfil?.rol ?? null,
    nombre: miembro ? `${miembro.nombre} ${miembro.apellido}` : (perfil?.nombre_visible ?? ""),
    miembroId: miembro?.id ?? null,
  };
}

/** Exige uno de los roles o redirige al ingreso. Validación de UX: la seguridad real está en RLS/RPC. */
export async function exigirRol(...roles: Rol[]): Promise<Usuario> {
  const u = await usuarioActual();
  if (!u) redirect("/ingresar");
  if (!u.rol || !roles.includes(u.rol)) redirect("/sin-permiso");
  return u;
}
