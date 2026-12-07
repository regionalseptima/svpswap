import "server-only";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "./tipos-db";

/**
 * Cliente con la clave secreta: SALTEA RLS. Solo para operaciones que el
 * servidor hace después de verificar permisos (canje de credenciales,
 * registro del resultado calculado, alta de cuentas de concejales).
 */
export function supabaseAdmin() {
  const clave = process.env.SUPABASE_SECRET_KEY;
  if (!clave) throw new Error("Falta SUPABASE_SECRET_KEY");
  return createClient<Database>(process.env.NEXT_PUBLIC_SUPABASE_URL!, clave, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
