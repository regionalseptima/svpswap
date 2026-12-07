"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { canjearPin, canjearToken, tokenDeIngreso, type ResultadoCanje } from "@/lib/auth/credenciales";
import { supabaseServidor } from "@/lib/supabase/servidor";

export type EstadoIngreso = { error: string | null };

async function completarIngresoConcejal(canje: ResultadoCanje): Promise<EstadoIngreso> {
  if (!canje.ok) return { error: canje.error };
  const supabase = await supabaseServidor();
  // Cierra cualquier sesión previa en este navegador.
  await supabase.auth.signOut({ scope: "local" });
  const { error } = await supabase.auth.verifyOtp({ token_hash: await tokenDeIngreso(canje.email), type: "magiclink" });
  if (error) return { error: "No se pudo iniciar la sesión. Intentá de nuevo." };
  const ua = (await headers()).get("user-agent");
  const { error: e2 } = await supabase.rpc("registrar_dispositivo", { p_user_agent: ua ?? undefined });
  if (e2) return { error: e2.message };
  redirect("/concejal");
}

export async function ingresarConPin(_: EstadoIngreso, datos: FormData): Promise<EstadoIngreso> {
  const codigo = String(datos.get("codigo") ?? "").trim();
  const pin = String(datos.get("pin") ?? "").replace(/\D/g, "");
  if (!codigo || pin.length !== 6) return { error: "Ingresá el código de la credencial y el PIN de 6 dígitos." };
  return completarIngresoConcejal(await canjearPin(codigo, pin));
}

export async function ingresarConToken(_: EstadoIngreso, datos: FormData): Promise<EstadoIngreso> {
  const token = String(datos.get("token") ?? "");
  if (!token) return { error: "El link no es válido." };
  return completarIngresoConcejal(await canjearToken(token));
}

export async function ingresarPersonal(_: EstadoIngreso, datos: FormData): Promise<EstadoIngreso> {
  const email = String(datos.get("email") ?? "").trim();
  const clave = String(datos.get("clave") ?? "");
  const supabase = await supabaseServidor();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password: clave });
  if (error || !data.user) return { error: "Email o contraseña incorrectos." };
  const { data: perfil } = await supabase.from("perfiles").select("rol").eq("user_id", data.user.id).maybeSingle();
  if (!perfil || perfil.rol === "concejal") {
    await supabase.auth.signOut();
    return { error: "Esta cuenta no es del personal del Concejo. Los concejales ingresan con su credencial." };
  }
  redirect(perfil.rol === "presidencia" ? "/presidencia" : "/secretaria");
}

export async function salir() {
  const supabase = await supabaseServidor();
  await supabase.auth.signOut({ scope: "local" });
  redirect("/ingresar");
}
