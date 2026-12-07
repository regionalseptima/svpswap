import "server-only";
import { leerRegla } from "@/lib/envivo/reglas";
import { etiquetaRegla, type Resultado } from "@/lib/reglamento";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { supabaseServidor } from "@/lib/supabase/servidor";

/**
 * Datos completos de una sesión para el acta y las exportaciones.
 * Se leen con la sesión de quien pide (RLS): el público solo obtiene sesiones
 * públicas y los votos nominales ya cerrados.
 */
export async function datosActa(sesionId: string) {
  const sb = await supabaseServidor();
  const { data: sesion } = await sb.from("sesiones").select("*").eq("id", sesionId).maybeSingle();
  if (!sesion) return null;
  const [cuerpo, padron, asistencia, movimientos, cuartos, secciones, items, mociones, votaciones, eventos] = await Promise.all([
    sb.from("cuerpo").select("nombre, localidad").maybeSingle(),
    sb.from("sesion_padron").select("*").eq("sesion_id", sesionId).order("orden"),
    sb.from("asistencia").select("*").eq("sesion_id", sesionId),
    sb.from("movimientos").select("*").eq("sesion_id", sesionId).order("hora"),
    sb.from("cuartos_intermedios").select("*").eq("sesion_id", sesionId).order("inicio"),
    sb.from("od_secciones").select("*").eq("sesion_id", sesionId).order("posicion"),
    sb.from("od_items").select("*, expediente:expedientes(numero, caratula, tipo, autor)").eq("sesion_id", sesionId).order("posicion"),
    sb.from("mociones").select("*").eq("sesion_id", sesionId).order("creada_en"),
    sb.from("votaciones").select("*").eq("sesion_id", sesionId).order("numero"),
    sb.from("eventos").select("id, tipo, descripcion, ocurrido_en, hash").eq("sesion_id", sesionId).order("id"),
  ]);
  const ids = (votaciones.data ?? []).map((v) => v.id);
  const { data: nominales } = ids.length
    ? await sb.from("votos_nominales").select("*").in("votacion_id", ids)
    : { data: [] };

  // Integridad de la cadena de eventos (función de solo lectura).
  let cadenaIntegra: boolean | null = null;
  try {
    const { data, error } = await supabaseAdmin().rpc("verificar_cadena_eventos");
    if (!error) cadenaIntegra = data === null;
  } catch {
    cadenaIntegra = null;
  }

  const presente = new Map((asistencia.data ?? []).map((a) => [a.miembro_id, a]));
  const vots = (votaciones.data ?? []).map((v) => ({
    ...v,
    reglaTexto: etiquetaRegla(leerRegla(v.regla)),
    res: v.resultado as unknown as Resultado | null,
    nominal: (nominales ?? []).filter((n) => n.votacion_id === v.id).sort((a, b) => a.apellido.localeCompare(b.apellido)),
  }));
  const evs = eventos.data ?? [];
  return {
    cuerpo: cuerpo.data,
    sesion,
    padron: padron.data ?? [],
    presente,
    movimientos: movimientos.data ?? [],
    cuartos: cuartos.data ?? [],
    secciones: secciones.data ?? [],
    items: items.data ?? [],
    mociones: mociones.data ?? [],
    votaciones: vots,
    eventos: evs,
    ultimoHash: evs.at(-1)?.hash ?? null,
    cadenaIntegra,
  };
}

export type DatosActa = NonNullable<Awaited<ReturnType<typeof datosActa>>>;
