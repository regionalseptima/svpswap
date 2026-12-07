import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { Database } from "./tipos-db";

/**
 * Cliente de Supabase con la sesión del usuario (cookies). Respeta RLS:
 * úsese para todo lo que hace una persona.
 */
export async function supabaseServidor() {
  const almacen = await cookies();
  return createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll: () => almacen.getAll(),
        setAll: (lista) => {
          try {
            for (const { name, value, options } of lista) almacen.set(name, value, options);
          } catch {
            // Llamado desde un Server Component: la renovación la hace proxy.ts.
          }
        },
      },
    },
  );
}
