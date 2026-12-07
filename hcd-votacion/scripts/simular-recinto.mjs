#!/usr/bin/env node
/**
 * Simulador de recinto, SOLO para desarrollo y demostraciones.
 * Conecta N concejales "virtuales" a la sesión: dan el presente, mantienen el
 * latido y votan al azar cada vez que Presidencia abre una votación.
 *
 *   node --env-file=.env.local scripts/simular-recinto.mjs [--sesion <id>] [--presentes 20] [--sin-votar] [--excluir <miembro_id,...>]
 *
 * Usa la clave secreta: no lo corras contra una base de producción.
 */
import { createClient } from "@supabase/supabase-js";

const args = process.argv.slice(2);
const arg = (n, d) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : d; };
const URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const PUB = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const SEC = process.env.SUPABASE_SECRET_KEY;
if (!URL || !PUB || !SEC) { console.error("Faltan variables de entorno (usá --env-file=.env.local)"); process.exit(1); }
if (!/localhost|127\.0\.0\.1/.test(URL) && !args.includes("--si-se-lo-que-hago")) {
  console.error("Esto no apunta a una base local. Abortado."); process.exit(1);
}

const admin = createClient(URL, SEC, { auth: { persistSession: false } });
let sesionId = arg("sesion");
if (!sesionId) {
  const { data } = await admin.from("sesiones").select("id, estado").neq("estado", "levantada").order("fecha").limit(1);
  sesionId = data?.[0]?.id;
}
if (!sesionId) { console.error("No hay sesiones en curso ni convocadas."); process.exit(1); }
const cantidad = Number(arg("presentes", "20"));
const excluir = new Set((arg("excluir", "") || "").split(",").filter(Boolean));
const votar = !args.includes("--sin-votar");

const { data: padron } = await admin.from("sesion_padron").select("miembro_id, apellido, es_presidencia").eq("sesion_id", sesionId).order("orden");
const elegidos = padron.filter((p) => !p.es_presidencia && !excluir.has(p.miembro_id)).slice(0, cantidad);
const presidencia = padron.find((p) => p.es_presidencia);

async function cuenta(miembroId) {
  const { data: m } = await admin.from("miembros").select("user_id").eq("id", miembroId).single();
  const email = `concejal-${miembroId}@usuarios.concejo.test`;
  if (!m.user_id) {
    const { data, error } = await admin.auth.admin.createUser({ email, email_confirm: true, user_metadata: { miembro_id: miembroId } });
    if (error) throw error;
    await admin.from("miembros").update({ user_id: data.user.id }).eq("id", miembroId);
    await admin.from("perfiles").upsert({ user_id: data.user.id, rol: "concejal", miembro_id: miembroId });
    return email;
  }
  const { data } = await admin.auth.admin.getUserById(m.user_id);
  return data.user.email;
}

async function conectar(p) {
  const email = await cuenta(p.miembro_id);
  const { data: link } = await admin.auth.admin.generateLink({ type: "magiclink", email });
  const sb = createClient(URL, PUB, { auth: { persistSession: false, autoRefreshToken: true } });
  const { error } = await sb.auth.verifyOtp({ token_hash: link.properties.hashed_token, type: "magiclink" });
  if (error) throw error;
  await sb.rpc("registrar_dispositivo", { p_user_agent: "simulador-recinto" });
  return { ...p, sb };
}

console.log(`Conectando ${elegidos.length} concejales a la sesión ${sesionId}…`);
const bancas = [];
for (const p of elegidos) {
  try { bancas.push(await conectar(p)); } catch (e) { console.error(p.apellido, e.message); }
}
for (const b of bancas) {
  const { error } = await b.sb.rpc("dar_presente", { p_sesion: sesionId });
  if (error) console.error(b.apellido, error.message);
  await new Promise((r) => setTimeout(r, 120));
}
console.log(`${bancas.length} presentes. Presidencia: ${presidencia?.apellido ?? "—"}. Ctrl+C para salir.`);

// Latido para que no figuren "sin conexión".
setInterval(() => bancas.forEach((b) => b.sb.rpc("latido")), 10_000);

// Tendencia por bloque para que los resultados no sean puro ruido.
const tendencia = new Map();
const votadas = new Set();
async function revisar() {
  const { data: v } = await admin.from("votaciones").select("id, numero, titulo").eq("sesion_id", sesionId).eq("estado", "abierta").maybeSingle();
  if (!v || votadas.has(v.id) || !votar) return;
  votadas.add(v.id);
  console.log(`Votación ${v.numero} abierta: ${v.titulo}`);
  const sesgo = Math.random();
  for (const b of bancas) {
    const demora = 400 + Math.random() * 6000;
    setTimeout(async () => {
      const t = tendencia.get(b.miembro_id) ?? Math.random();
      tendencia.set(b.miembro_id, t);
      const opcion = Math.random() < (t + sesgo) / 2 + 0.15 ? "afirmativo" : "negativo";
      const { error } = await b.sb.rpc("emitir_voto", { p_votacion: v.id, p_opcion: opcion });
      if (error) console.error(`  ${b.apellido}: ${error.message}`);
    }, demora);
  }
}
setInterval(revisar, 1500);
