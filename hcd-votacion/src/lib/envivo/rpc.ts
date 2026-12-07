"use client";

import { mensajeError } from "@/lib/errores";
import { supabaseNavegador } from "@/lib/supabase/cliente";
import type { Database } from "@/lib/supabase/tipos-db";

type Funciones = Database["public"]["Functions"];

/** Llama una RPC desde el navegador; la base valida el rol de quien llama. */
export async function rpc<K extends keyof Funciones>(
  nombre: K,
  args: Funciones[K]["Args"],
): Promise<{ ok: true; datos: Funciones[K]["Returns"] } | { ok: false; error: string }> {
  const { data, error } = await supabaseNavegador().rpc(nombre, args as never);
  if (error) return { ok: false, error: mensajeError(error) };
  return { ok: true, datos: data as Funciones[K]["Returns"] };
}
