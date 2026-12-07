"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { generarCredenciales as generar, type CredencialNueva } from "@/lib/auth/credenciales";
import { exigirRol } from "@/lib/auth/sesion";
import { falla, type Resultado } from "@/lib/errores";
import {
  esNumeroExpedienteValido,
  normalizarNumeroExpediente,
  normalizarReglamento,
  type Reglamento,
} from "@/lib/reglamento";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { supabaseServidor } from "@/lib/supabase/servidor";
import type { Database } from "@/lib/supabase/tipos-db";

type Enums = Database["public"]["Enums"];
const txt = (d: FormData, k: string) => String(d.get(k) ?? "").trim();
const opt = (d: FormData, k: string) => txt(d, k) || null;

async function cliente() {
  await exigirRol("admin", "secretaria");
  return supabaseServidor();
}

/* ------------------------------------------------------------------ */
/* Bloques, interbloques, comisiones                                   */
/* ------------------------------------------------------------------ */

export async function guardarBloque(_: unknown, d: FormData): Promise<Resultado> {
  const sb = await cliente();
  const id = opt(d, "id");
  const fila = {
    nombre: txt(d, "nombre"),
    sigla: opt(d, "sigla"),
    color: txt(d, "color") || "#64748b",
    interbloque_id: opt(d, "interbloque_id"),
    orden: Number(d.get("orden") ?? 0) || 0,
  };
  if (!fila.nombre) return { ok: false, error: "El bloque necesita un nombre." };
  const { error } = id ? await sb.from("bloques").update(fila).eq("id", id) : await sb.from("bloques").insert(fila);
  if (error) return falla(error);
  revalidatePath("/secretaria/cuerpo");
  return { ok: true };
}

export async function borrarBloque(id: string): Promise<Resultado> {
  const sb = await cliente();
  const { count } = await sb.from("miembros").select("id", { count: "exact", head: true }).eq("bloque_id", id).eq("activo", true);
  if (count) return { ok: false, error: "El bloque tiene concejales activos. Pasalos a otro bloque antes de borrarlo." };
  const { error } = await sb.from("bloques").delete().eq("id", id);
  if (error) return falla(error);
  revalidatePath("/secretaria/cuerpo");
  return { ok: true };
}

export async function guardarInterbloque(_: unknown, d: FormData): Promise<Resultado> {
  const sb = await cliente();
  const id = opt(d, "id");
  const fila = { nombre: txt(d, "nombre"), color: txt(d, "color") || "#64748b" };
  if (!fila.nombre) return { ok: false, error: "El interbloque necesita un nombre." };
  const { error } = id ? await sb.from("interbloques").update(fila).eq("id", id) : await sb.from("interbloques").insert(fila);
  if (error) return falla(error);
  revalidatePath("/secretaria/cuerpo");
  return { ok: true };
}

export async function borrarInterbloque(id: string): Promise<Resultado> {
  const sb = await cliente();
  const { error } = await sb.from("interbloques").delete().eq("id", id);
  if (error) return falla(error);
  revalidatePath("/secretaria/cuerpo");
  return { ok: true };
}

export async function guardarComision(_: unknown, d: FormData): Promise<Resultado> {
  const sb = await cliente();
  const id = opt(d, "id");
  const fila = { nombre: txt(d, "nombre"), sigla: opt(d, "sigla") };
  if (!fila.nombre) return { ok: false, error: "La comisión necesita un nombre." };
  const { error } = id ? await sb.from("comisiones").update(fila).eq("id", id) : await sb.from("comisiones").insert(fila);
  if (error) return falla(error);
  revalidatePath("/secretaria/comisiones");
  revalidatePath("/secretaria/expedientes");
  return { ok: true };
}

/* ------------------------------------------------------------------ */
/* Miembros                                                            */
/* ------------------------------------------------------------------ */

export async function guardarMiembro(_: unknown, d: FormData): Promise<Resultado> {
  const sb = await cliente();
  const id = opt(d, "id");
  const fila: Database["public"]["Tables"]["miembros"]["Update"] = {
    nombre: txt(d, "nombre"),
    apellido: txt(d, "apellido"),
    bloque_id: opt(d, "bloque_id"),
    tipo: (txt(d, "tipo") || "concejal") as Enums["tipo_miembro"],
  };
  if (!fila.nombre || !fila.apellido) return { ok: false, error: "Completá nombre y apellido." };

  const foto = d.get("foto");
  if (foto instanceof File && foto.size > 0) {
    if (foto.size > 2 * 1024 * 1024) return { ok: false, error: "La foto no puede superar los 2 MB." };
    const ext = foto.type === "image/png" ? "png" : foto.type === "image/webp" ? "webp" : "jpg";
    const ruta = `miembros/${crypto.randomUUID()}.${ext}`;
    const { error } = await sb.storage.from("fotos").upload(ruta, foto, { contentType: foto.type, upsert: false });
    if (error) return { ok: false, error: `No se pudo subir la foto: ${error.message}` };
    fila.foto_url = sb.storage.from("fotos").getPublicUrl(ruta).data.publicUrl;
  }
  if (d.get("quitar_foto") === "1") fila.foto_url = null;

  const { error } = id
    ? await sb.from("miembros").update(fila).eq("id", id)
    : await sb.from("miembros").insert(fila as Database["public"]["Tables"]["miembros"]["Insert"]);
  if (error) return falla(error);
  revalidatePath("/secretaria/cuerpo");
  return { ok: true };
}

export async function cambiarAlta(id: string, activo: boolean): Promise<Resultado> {
  const sb = await cliente();
  const { error } = await sb
    .from("miembros")
    .update({ activo, dado_de_baja_en: activo ? null : new Date().toISOString() })
    .eq("id", id);
  if (error) return falla(error);
  revalidatePath("/secretaria/cuerpo");
  return { ok: true };
}

/* ------------------------------------------------------------------ */
/* Expedientes                                                         */
/* ------------------------------------------------------------------ */

export async function guardarExpediente(_: unknown, d: FormData): Promise<Resultado<string>> {
  const sb = await cliente();
  const id = opt(d, "id");
  const numero = normalizarNumeroExpediente(txt(d, "numero"));
  if (!esNumeroExpedienteValido(numero)) {
    return { ok: false, error: "El número debe tener el formato número-letra(s)-año, por ejemplo 1234-D-2026." };
  }
  const fila = {
    numero,
    caratula: txt(d, "caratula"),
    autor: txt(d, "autor"),
    bloque_id: opt(d, "bloque_id"),
    tipo: txt(d, "tipo") as Enums["tipo_expediente"],
    comision_id: opt(d, "comision_id"),
    fecha_ingreso: txt(d, "fecha_ingreso") || new Date().toISOString().slice(0, 10),
  };
  if (!fila.caratula) return { ok: false, error: "La carátula es obligatoria." };
  const res = id
    ? await sb.from("expedientes").update(fila).eq("id", id).select("id").single()
    : await sb.from("expedientes").insert(fila).select("id").single();
  if (res.error) return falla(res.error);
  revalidatePath("/secretaria/expedientes");
  if (!id) redirect(`/secretaria/expedientes/${res.data.id}`);
  return { ok: true, datos: res.data.id };
}

export async function guardarDespacho(_: unknown, d: FormData): Promise<Resultado> {
  const sb = await cliente();
  const expediente_id = txt(d, "expediente_id");
  const { error } = await sb.from("despachos").insert({
    expediente_id,
    comision_id: opt(d, "comision_id"),
    tipo: txt(d, "tipo") as Enums["tipo_despacho"],
    texto: txt(d, "texto"),
    fecha: txt(d, "fecha") || undefined,
  });
  if (error) return falla(error);
  revalidatePath(`/secretaria/expedientes/${expediente_id}`);
  return { ok: true };
}

export async function borrarDespacho(id: string, expedienteId: string): Promise<Resultado> {
  const sb = await cliente();
  const { error } = await sb.from("despachos").delete().eq("id", id);
  if (error) return falla(error);
  revalidatePath(`/secretaria/expedientes/${expedienteId}`);
  return { ok: true };
}

export async function guardarArticulo(_: unknown, d: FormData): Promise<Resultado> {
  const sb = await cliente();
  const expediente_id = txt(d, "expediente_id");
  const numero = Number(d.get("numero"));
  if (!Number.isInteger(numero) || numero < 1) return { ok: false, error: "Número de artículo inválido." };
  const { error } = await sb
    .from("articulos")
    .upsert({ expediente_id, numero, texto: txt(d, "texto") }, { onConflict: "expediente_id,numero" });
  if (error) return falla(error);
  revalidatePath(`/secretaria/expedientes/${expediente_id}`);
  return { ok: true };
}

export async function borrarArticulo(id: string, expedienteId: string): Promise<Resultado> {
  const sb = await cliente();
  const { error } = await sb.from("articulos").delete().eq("id", id);
  if (error) return falla(error);
  revalidatePath(`/secretaria/expedientes/${expedienteId}`);
  return { ok: true };
}

/* ------------------------------------------------------------------ */
/* Reglamento                                                          */
/* ------------------------------------------------------------------ */

export async function guardarReglamento(reglamento: Reglamento): Promise<Resultado> {
  const sb = await cliente();
  const r = normalizarReglamento(reglamento);
  if (r.quorum.regla === "fraccion" && (!r.quorum.numerador || !r.quorum.denominador || r.quorum.numerador > r.quorum.denominador)) {
    return { ok: false, error: "La fracción del quórum no es válida." };
  }
  if (r.segundosSinConexion < 10 || r.segundosSinConexion > 300) {
    return { ok: false, error: "El tiempo para considerar a alguien sin conexión debe estar entre 10 y 300 segundos." };
  }
  const { error } = await sb.from("cuerpo").update({ reglamento: r as never, actualizado_en: new Date().toISOString() }).eq("id", 1);
  if (error) return falla(error);
  // Las sesiones convocadas toman el reglamento nuevo; las abiertas lo conservan.
  await sb.from("sesiones").update({ reglamento: r as never }).eq("estado", "convocada");
  revalidatePath("/secretaria/reglamento");
  return { ok: true };
}

/* ------------------------------------------------------------------ */
/* Sesiones, padrón y orden del día                                    */
/* ------------------------------------------------------------------ */

const SECCIONES_INICIALES = [
  "Comunicaciones oficiales",
  "Despachos de comisión",
  "Expedientes sobre tablas",
];

export async function crearSesion(_: unknown, d: FormData): Promise<Resultado> {
  const sb = await cliente();
  const { data: cuerpo } = await sb.from("cuerpo").select("reglamento").eq("id", 1).single();
  const { data: sesion, error } = await sb
    .from("sesiones")
    .insert({
      numero: Number(d.get("numero")),
      periodo: Number(d.get("periodo")) || new Date().getFullYear(),
      tipo: txt(d, "tipo") as Enums["tipo_sesion"],
      titulo: txt(d, "titulo"),
      fecha: txt(d, "fecha"),
      hora_convocada: opt(d, "hora"),
      publica: d.get("publica") !== "0",
      reglamento: normalizarReglamento(cuerpo?.reglamento) as never,
    })
    .select("id")
    .single();
  if (error) return falla(error);
  await sb.from("od_secciones").insert(SECCIONES_INICIALES.map((titulo, i) => ({ sesion_id: sesion.id, titulo, posicion: i + 1 })));
  // Padrón inicial: todos los miembros activos.
  const { data: miembros } = await sb.from("miembros").select("id").eq("activo", true);
  if (miembros?.length) {
    await sb.rpc("armar_padron", { p_sesion: sesion.id, p_miembros: miembros.map((m) => m.id), p_presidencia: undefined as never });
  }
  redirect(`/secretaria/sesiones/${sesion.id}`);
}

export async function actualizarSesion(_: unknown, d: FormData): Promise<Resultado> {
  const sb = await cliente();
  const id = txt(d, "id");
  const { error } = await sb
    .from("sesiones")
    .update({
      numero: Number(d.get("numero")),
      tipo: txt(d, "tipo") as Enums["tipo_sesion"],
      titulo: txt(d, "titulo"),
      fecha: txt(d, "fecha"),
      hora_convocada: opt(d, "hora"),
      publica: d.get("publica") !== "0",
    })
    .eq("id", id);
  if (error) return falla(error);
  revalidatePath(`/secretaria/sesiones/${id}`);
  return { ok: true };
}

export async function borrarSesion(id: string): Promise<Resultado> {
  const sb = await cliente();
  const { error, count } = await sb.from("sesiones").delete({ count: "exact" }).eq("id", id);
  if (error) return falla(error);
  if (!count) return { ok: false, error: "Solo se puede borrar una sesión convocada que todavía no tuvo actividad." };
  redirect("/secretaria/sesiones");
}

export async function armarPadron(sesionId: string, miembros: string[], presidencia: string | null): Promise<Resultado> {
  const sb = await cliente();
  const { error } = await sb.rpc("armar_padron", {
    p_sesion: sesionId,
    p_miembros: miembros,
    p_presidencia: (presidencia ?? undefined) as never,
  });
  if (error) return falla(error);
  revalidatePath(`/secretaria/sesiones/${sesionId}`);
  return { ok: true };
}

export async function agregarSeccion(sesionId: string, titulo: string): Promise<Resultado> {
  const sb = await cliente();
  const { data: ultimas } = await sb.from("od_secciones").select("posicion").eq("sesion_id", sesionId).order("posicion", { ascending: false }).limit(1);
  const { error } = await sb.from("od_secciones").insert({ sesion_id: sesionId, titulo: titulo.trim() || "Nueva sección", posicion: (ultimas?.[0]?.posicion ?? 0) + 1 });
  if (error) return falla(error);
  revalidatePath(`/secretaria/sesiones/${sesionId}`);
  return { ok: true };
}

export async function renombrarSeccion(sesionId: string, id: string, titulo: string): Promise<Resultado> {
  const sb = await cliente();
  const { error } = await sb.from("od_secciones").update({ titulo: titulo.trim() }).eq("id", id);
  if (error) return falla(error);
  revalidatePath(`/secretaria/sesiones/${sesionId}`);
  return { ok: true };
}

export async function borrarSeccion(sesionId: string, id: string): Promise<Resultado> {
  const sb = await cliente();
  const { count } = await sb.from("od_items").select("id", { count: "exact", head: true }).eq("seccion_id", id);
  if (count) return { ok: false, error: "La sección tiene asuntos. Movelos o quitalos primero." };
  const { error } = await sb.from("od_secciones").delete().eq("id", id);
  if (error) return falla(error);
  revalidatePath(`/secretaria/sesiones/${sesionId}`);
  return { ok: true };
}

export async function agregarItem(
  sesionId: string,
  seccionId: string,
  expedienteId: string | null,
  titulo: string,
): Promise<Resultado> {
  const sb = await cliente();
  const { data: ultimos } = await sb.from("od_items").select("posicion").eq("seccion_id", seccionId).order("posicion", { ascending: false }).limit(1);
  let enParticular = false;
  if (expedienteId) {
    const { count } = await sb.from("articulos").select("id", { count: "exact", head: true }).eq("expediente_id", expedienteId);
    enParticular = (count ?? 0) > 2;
  }
  const { error } = await sb.from("od_items").insert({
    sesion_id: sesionId,
    seccion_id: seccionId,
    expediente_id: expedienteId,
    titulo: titulo.trim(),
    posicion: (ultimos?.[0]?.posicion ?? 0) + 1,
    votacion_en_particular: enParticular,
  });
  if (error) return falla(error);
  revalidatePath(`/secretaria/sesiones/${sesionId}`);
  return { ok: true };
}

export async function actualizarItem(
  sesionId: string,
  id: string,
  cambios: { regla?: { tipo: string; base: string } | null; votacion_en_particular?: boolean; notas?: string; titulo?: string },
): Promise<Resultado> {
  const sb = await cliente();
  const { error } = await sb.from("od_items").update(cambios as never).eq("id", id);
  if (error) return falla(error);
  revalidatePath(`/secretaria/sesiones/${sesionId}`);
  return { ok: true };
}

export async function quitarItem(sesionId: string, id: string): Promise<Resultado> {
  const sb = await cliente();
  const { error, count } = await sb.from("od_items").delete({ count: "exact" }).eq("id", id);
  if (error) return falla(error);
  if (!count) return { ok: false, error: "Solo se pueden quitar asuntos que todavía no se trataron." };
  revalidatePath(`/secretaria/sesiones/${sesionId}`);
  return { ok: true };
}

export async function reordenarOrdenDelDia(
  sesionId: string,
  secciones: { id: string; posicion: number }[],
  items: { id: string; seccion_id: string; posicion: number }[],
): Promise<Resultado> {
  const sb = await cliente();
  const { error } = await sb.rpc("reordenar_orden_del_dia", {
    p_sesion: sesionId,
    p_secciones: secciones,
    p_items: items,
  });
  if (error) return falla(error);
  revalidatePath(`/secretaria/sesiones/${sesionId}`);
  return { ok: true };
}

/* ------------------------------------------------------------------ */
/* Credenciales                                                        */
/* ------------------------------------------------------------------ */

export async function generarCredenciales(
  sesionId: string,
  miembros: string[],
  horas: number,
): Promise<Resultado<CredencialNueva[]>> {
  const u = await exigirRol("admin", "secretaria");
  if (!miembros.length) return { ok: false, error: "Elegí al menos un concejal." };
  if (horas < 1 || horas > 72) return { ok: false, error: "La vigencia debe estar entre 1 y 72 horas." };
  // Verifica con la sesión del usuario que los miembros integran el padrón.
  const sb = await supabaseServidor();
  const { data: padron } = await sb.from("sesion_padron").select("miembro_id").eq("sesion_id", sesionId).in("miembro_id", miembros);
  const validos = (padron ?? []).map((p) => p.miembro_id);
  if (validos.length !== miembros.length) return { ok: false, error: "Algún concejal no integra el padrón de la sesión." };
  try {
    const datos = await generar(validos, sesionId, horas, u.id);
    await supabaseAdmin().from("eventos").insert({
      sesion_id: sesionId,
      categoria: "administrativo",
      tipo: "credenciales",
      descripcion: `Secretaría generó ${datos.length} credenciales de ingreso (vigencia ${horas} h)`,
      datos: { miembros: validos, horas },
      actor_user_id: u.id,
    });
    return { ok: true, datos };
  } catch (e) {
    return falla(e as Error);
  }
}
