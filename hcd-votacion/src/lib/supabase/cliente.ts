"use client";

import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "./tipos-db";

let cliente: ReturnType<typeof createBrowserClient<Database>> | undefined;

/** Cliente de Supabase para el navegador (una sola instancia por pestaña). */
export function supabaseNavegador() {
  cliente ??= createBrowserClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
  );
  return cliente;
}
