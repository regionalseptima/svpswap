#!/usr/bin/env node
/**
 * Crea (o actualiza) un usuario del personal del Concejo: admin, presidencia o secretaria.
 * Es la forma de dar de alta el primer usuario en producción, donde NO se carga el seed.
 *
 *   node scripts/crear-admin.mjs <email> <rol> "<Nombre visible>"
 *
 * Pide la contraseña por la terminal (no queda en el historial). Requiere
 * NEXT_PUBLIC_SUPABASE_URL y SUPABASE_SECRET_KEY en el entorno.
 */
import { createClient } from "@supabase/supabase-js";
import { createInterface } from "node:readline/promises";

const [email, rol, nombre = ""] = process.argv.slice(2);
const ROLES = ["admin", "presidencia", "secretaria"];
if (!email || !ROLES.includes(rol)) {
  console.error(`Uso: node scripts/crear-admin.mjs <email> <${ROLES.join("|")}> "<Nombre visible>"`);
  process.exit(1);
}
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const clave = process.env.SUPABASE_SECRET_KEY;
if (!url || !clave) { console.error("Faltan NEXT_PUBLIC_SUPABASE_URL o SUPABASE_SECRET_KEY"); process.exit(1); }

const rl = createInterface({ input: process.stdin, output: process.stdout });
const password = (await rl.question("Contraseña (mínimo 12 caracteres): ")).trim();
rl.close();
if (password.length < 12) { console.error("La contraseña es demasiado corta."); process.exit(1); }

const admin = createClient(url, clave, { auth: { persistSession: false } });
let userId;
const { data: creado, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
if (error) {
  // Si ya existe, se busca y se actualiza la contraseña.
  const { data: lista } = await admin.auth.admin.listUsers({ perPage: 1000 });
  const u = lista?.users.find((x) => x.email?.toLowerCase() === email.toLowerCase());
  if (!u) { console.error("No se pudo crear el usuario:", error.message); process.exit(1); }
  await admin.auth.admin.updateUserById(u.id, { password });
  userId = u.id;
} else {
  userId = creado.user.id;
}
const { error: e2 } = await admin.from("perfiles").upsert({ user_id: userId, rol, nombre_visible: nombre || email });
if (e2) { console.error("No se pudo asignar el rol:", e2.message); process.exit(1); }
console.log(`Listo: ${email} con rol "${rol}".`);
