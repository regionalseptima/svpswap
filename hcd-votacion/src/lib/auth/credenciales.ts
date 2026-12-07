import "server-only";
import { createHash, randomBytes, randomInt, timingSafeEqual } from "node:crypto";
import { supabaseAdmin } from "@/lib/supabase/admin";

const MAX_INTENTOS_PIN = 5;
const ALFABETO_CODIGO = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // sin 0/O ni 1/I

export const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");
export const hashPin = (sal: string, pin: string) => sha256(`${sal}:${pin}`);

export interface CredencialNueva {
  miembroId: string;
  codigo: string;
  token: string;
  pin: string;
  expiraEn: string;
}

function codigoAleatorio(largo = 8) {
  let s = "";
  for (let i = 0; i < largo; i++) s += ALFABETO_CODIGO[randomInt(ALFABETO_CODIGO.length)];
  return s;
}

/**
 * Genera credenciales de un solo uso. Revoca las anteriores no usadas de esos
 * miembros. Devuelve los secretos en claro UNA sola vez (para imprimir).
 */
export async function generarCredenciales(
  miembros: string[],
  sesionId: string | null,
  horas: number,
  creadaPor: string,
): Promise<CredencialNueva[]> {
  const admin = supabaseAdmin();
  const ahora = new Date();
  const expiraEn = new Date(ahora.getTime() + horas * 3600_000).toISOString();
  await admin
    .from("credenciales")
    .update({ revocada_en: ahora.toISOString() })
    .in("miembro_id", miembros)
    .is("usada_en", null)
    .is("revocada_en", null);

  const nuevas: CredencialNueva[] = miembros.map((miembroId) => ({
    miembroId,
    codigo: codigoAleatorio(),
    token: randomBytes(24).toString("base64url"),
    pin: String(randomInt(0, 1_000_000)).padStart(6, "0"),
    expiraEn,
  }));
  const filas = nuevas.map((c) => {
    const sal = randomBytes(16).toString("hex");
    return {
      codigo: c.codigo,
      miembro_id: c.miembroId,
      sesion_id: sesionId,
      token_hash: sha256(c.token),
      pin_hash: hashPin(sal, c.pin),
      pin_sal: sal,
      expira_en: expiraEn,
      creada_por: creadaPor,
    };
  });
  const { error } = await admin.from("credenciales").insert(filas);
  if (error) throw new Error(`No se pudieron generar las credenciales: ${error.message}`);
  return nuevas;
}

export type ResultadoCanje = { ok: true; miembroId: string; email: string } | { ok: false; error: string };

type FilaCredencial = {
  id: string;
  miembro_id: string;
  pin_hash: string;
  pin_sal: string;
  intentos: number;
  expira_en: string;
  usada_en: string | null;
  revocada_en: string | null;
};

function validarVigencia(c: FilaCredencial | null): string | null {
  if (!c) return "La credencial no existe. Pedí una nueva a Secretaría.";
  if (c.revocada_en) return "Esta credencial fue reemplazada por una nueva. Pedí la vigente a Secretaría.";
  if (c.usada_en) return "Esta credencial ya se usó. Si necesitás volver a ingresar, pedí una nueva a Secretaría.";
  if (new Date(c.expira_en) < new Date()) return "La credencial venció. Pedí una nueva a Secretaría.";
  return null;
}

/** Marca la credencial como usada de forma atómica (solo gana un canje). */
async function consumir(id: string): Promise<boolean> {
  const { data } = await supabaseAdmin()
    .from("credenciales")
    .update({ usada_en: new Date().toISOString() })
    .eq("id", id)
    .is("usada_en", null)
    .is("revocada_en", null)
    .select("id");
  return (data?.length ?? 0) === 1;
}

/** Devuelve el email de la cuenta de Auth del miembro, creándola si hace falta. */
async function cuentaDelMiembro(miembroId: string): Promise<string> {
  const admin = supabaseAdmin();
  const { data: m, error } = await admin
    .from("miembros")
    .select("id, user_id, activo")
    .eq("id", miembroId)
    .single();
  if (error || !m) throw new Error("El miembro no existe");
  if (!m.activo) throw new Error("El miembro está dado de baja");
  const email = `concejal-${miembroId}@usuarios.concejo.test`;
  if (m.user_id) {
    const { data } = await admin.auth.admin.getUserById(m.user_id);
    if (data.user?.email) return data.user.email;
  }
  const { data: creado, error: e2 } = await admin.auth.admin.createUser({
    email,
    email_confirm: true,
    user_metadata: { miembro_id: miembroId },
  });
  if (e2 || !creado.user) throw new Error(`No se pudo crear la cuenta: ${e2?.message}`);
  await admin.from("miembros").update({ user_id: creado.user.id }).eq("id", miembroId);
  await admin.from("perfiles").upsert({ user_id: creado.user.id, rol: "concejal", miembro_id: miembroId });
  return email;
}

export async function canjearToken(token: string): Promise<ResultadoCanje> {
  const { data } = await supabaseAdmin()
    .from("credenciales")
    .select("id, miembro_id, pin_hash, pin_sal, intentos, expira_en, usada_en, revocada_en")
    .eq("token_hash", sha256(token))
    .maybeSingle();
  const error = validarVigencia(data);
  if (error || !data) return { ok: false, error: error ?? "Credencial inválida" };
  if (!(await consumir(data.id))) return { ok: false, error: "Esta credencial ya se usó." };
  return { ok: true, miembroId: data.miembro_id, email: await cuentaDelMiembro(data.miembro_id) };
}

export async function canjearPin(codigo: string, pin: string): Promise<ResultadoCanje> {
  const admin = supabaseAdmin();
  const { data } = await admin
    .from("credenciales")
    .select("id, miembro_id, pin_hash, pin_sal, intentos, expira_en, usada_en, revocada_en")
    .eq("codigo", codigo.trim().toUpperCase())
    .maybeSingle();
  const error = validarVigencia(data);
  if (error || !data) return { ok: false, error: error ?? "Credencial inválida" };
  if (data.intentos >= MAX_INTENTOS_PIN) {
    return { ok: false, error: "Se superó la cantidad de intentos. Pedí una credencial nueva a Secretaría." };
  }
  const esperado = Buffer.from(data.pin_hash, "hex");
  const recibido = Buffer.from(hashPin(data.pin_sal, pin.trim()), "hex");
  if (esperado.length !== recibido.length || !timingSafeEqual(esperado, recibido)) {
    await admin.from("credenciales").update({ intentos: data.intentos + 1 }).eq("id", data.id);
    const quedan = MAX_INTENTOS_PIN - data.intentos - 1;
    return {
      ok: false,
      error: quedan > 0 ? `PIN incorrecto. Te quedan ${quedan} intentos.` : "PIN incorrecto. La credencial quedó bloqueada.",
    };
  }
  if (!(await consumir(data.id))) return { ok: false, error: "Esta credencial ya se usó." };
  return { ok: true, miembroId: data.miembro_id, email: await cuentaDelMiembro(data.miembro_id) };
}

/**
 * Genera un token de un solo uso para iniciar la sesión de Auth del miembro
 * sin enviar correos (el canje ya validó la credencial).
 */
export async function tokenDeIngreso(email: string): Promise<string> {
  const { data, error } = await supabaseAdmin().auth.admin.generateLink({ type: "magiclink", email });
  if (error || !data.properties?.hashed_token) throw new Error(`No se pudo iniciar la sesión: ${error?.message}`);
  return data.properties.hashed_token;
}
