"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { calcularQuorum, normalizarReglamento, type Quorum, type Reglamento } from "@/lib/reglamento";
import { supabaseNavegador } from "@/lib/supabase/cliente";
import type { Database } from "@/lib/supabase/tipos-db";

type T = Database["public"]["Tables"];
export type Sesion = T["sesiones"]["Row"];
export type Padron = T["sesion_padron"]["Row"];
export type Asistencia = T["asistencia"]["Row"];
export type Movimiento = T["movimientos"]["Row"];
export type Cuarto = T["cuartos_intermedios"]["Row"];
export type Seccion = T["od_secciones"]["Row"];
export type Item = T["od_items"]["Row"] & {
  expediente: { id: string; numero: string; caratula: string; tipo: string; autor: string } | null;
};
export type Mocion = T["mociones"]["Row"];
export type Votacion = T["votaciones"]["Row"];
export type Nominal = T["votos_nominales"]["Row"];
export type Participacion = T["votacion_participacion"]["Row"];
export type Autorizacion = T["autorizaciones_abstencion"]["Row"];
export type Dispositivo = T["dispositivos_activos"]["Row"];
export type Evento = T["eventos"]["Row"];
export type Articulo = T["articulos"]["Row"];

export interface DatosSesion {
  sesion: Sesion;
  reglamento: Reglamento;
  padron: Padron[];
  asistencia: Asistencia[];
  movimientos: Movimiento[];
  cuartos: Cuarto[];
  secciones: Seccion[];
  items: Item[];
  articulos: Articulo[];
  mociones: Mocion[];
  votaciones: Votacion[];
  participacion: Participacion[];
  nominales: Nominal[];
  autorizaciones: Autorizacion[];
  dispositivos: Dispositivo[];
  miVoto: T["votos"]["Row"] | null;
  eventos: Evento[];
}

export interface EstadoEnVivo {
  datos: DatosSesion | null;
  error: string | null;
  /** Estado del canal de tiempo real. */
  conexion: "conectando" | "en_vivo" | "reconectando";
  /** ms a sumar a Date.now() para obtener la hora del servidor. */
  desfase: number;
  recargar: () => void;
}

interface Opciones {
  eventos?: number;
  /** Para el celular del concejal: trae su propio voto. */
  miembroId?: string | null;
}

async function cargar(id: string, op: Opciones): Promise<DatosSesion> {
  const sb = supabaseNavegador();
  const { data: sesion, error } = await sb.from("sesiones").select("*").eq("id", id).single();
  if (error || !sesion) throw new Error("No se encontró la sesión o no tenés acceso.");
  const [padron, asistencia, movimientos, cuartos, secciones, items, mociones, votaciones, autorizaciones, dispositivos, eventos] =
    await Promise.all([
      sb.from("sesion_padron").select("*").eq("sesion_id", id).order("orden"),
      sb.from("asistencia").select("*").eq("sesion_id", id),
      sb.from("movimientos").select("*").eq("sesion_id", id).order("hora"),
      sb.from("cuartos_intermedios").select("*").eq("sesion_id", id).order("inicio"),
      sb.from("od_secciones").select("*").eq("sesion_id", id).order("posicion"),
      sb.from("od_items").select("*, expediente:expedientes(id, numero, caratula, tipo, autor)").eq("sesion_id", id).order("posicion"),
      sb.from("mociones").select("*").eq("sesion_id", id).order("creada_en"),
      sb.from("votaciones").select("*").eq("sesion_id", id).order("numero"),
      sb.from("autorizaciones_abstencion").select("*").eq("sesion_id", id),
      sb.from("dispositivos_activos").select("*"),
      op.eventos
        ? sb.from("eventos").select("*").eq("sesion_id", id).order("id", { ascending: false }).limit(op.eventos)
        : Promise.resolve({ data: [] as Evento[] }),
    ]);
  const vots = votaciones.data ?? [];
  const ids = vots.map((v) => v.id);
  const abierta = vots.find((v) => v.estado === "abierta");
  const expIds = [...new Set((items.data ?? []).map((i) => i.expediente_id).filter(Boolean))] as string[];
  const [nominales, participacion, miVoto, articulos] = await Promise.all([
    ids.length ? sb.from("votos_nominales").select("*").in("votacion_id", ids) : Promise.resolve({ data: [] as Nominal[] }),
    abierta ? sb.from("votacion_participacion").select("*").eq("votacion_id", abierta.id) : Promise.resolve({ data: [] as Participacion[] }),
    abierta && op.miembroId
      ? sb.from("votos").select("*").eq("votacion_id", abierta.id).eq("miembro_id", op.miembroId).maybeSingle()
      : Promise.resolve({ data: null }),
    expIds.length ? sb.from("articulos").select("*").in("expediente_id", expIds).order("numero") : Promise.resolve({ data: [] as Articulo[] }),
  ]);
  return {
    sesion,
    reglamento: normalizarReglamento(sesion.reglamento),
    padron: padron.data ?? [],
    asistencia: asistencia.data ?? [],
    movimientos: movimientos.data ?? [],
    cuartos: cuartos.data ?? [],
    secciones: secciones.data ?? [],
    items: (items.data ?? []) as Item[],
    articulos: articulos.data ?? [],
    mociones: mociones.data ?? [],
    votaciones: vots,
    participacion: participacion.data ?? [],
    nominales: nominales.data ?? [],
    autorizaciones: autorizaciones.data ?? [],
    dispositivos: dispositivos.data ?? [],
    miVoto: miVoto.data ?? null,
    eventos: eventos.data ?? [],
  };
}

const TABLAS_CON_SESION = [
  "asistencia",
  "movimientos",
  "cuartos_intermedios",
  "od_secciones",
  "od_items",
  "mociones",
  "votaciones",
  "autorizaciones_abstencion",
  "eventos",
] as const;
const TABLAS_SIN_SESION = ["votacion_participacion", "votos_nominales", "votos", "dispositivos_activos"] as const;

/**
 * Estado en vivo de una sesión: foto inicial + suscripción a cambios.
 * Ante cualquier cambio (o una reconexión) se vuelve a pedir la foto completa,
 * así nunca se pierde un evento ocurrido mientras el dispositivo estaba caído.
 */
export function useSesionEnVivo(sesionId: string | null, op: Opciones = {}): EstadoEnVivo {
  const [datos, setDatos] = useState<DatosSesion | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [conexion, setConexion] = useState<EstadoEnVivo["conexion"]>("conectando");
  const [desfase, setDesfase] = useState(0);
  const temporizador = useRef<ReturnType<typeof setTimeout> | null>(null);
  const enCurso = useRef(false);
  const pendiente = useRef(false);
  const opRef = useRef(op);
  useEffect(() => {
    opRef.current = op;
  });

  // eslint-disable-next-line react-hooks/preserve-manual-memoization -- usa refs a propósito (cola de recargas)
  const recargar = useCallback(() => {
    if (!sesionId) return;
    if (temporizador.current) clearTimeout(temporizador.current);
    temporizador.current = setTimeout(async () => {
      if (enCurso.current) { pendiente.current = true; return; }
      enCurso.current = true;
      try {
        const d = await cargar(sesionId, opRef.current);
        setDatos(d);
        setError(null);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        enCurso.current = false;
        if (pendiente.current) { pendiente.current = false; recargar(); }
      }
    }, 120);
  }, [sesionId]);

  const sincronizarReloj = useCallback(async () => {
    const t0 = Date.now();
    const { data } = await supabaseNavegador().rpc("ahora");
    const t1 = Date.now();
    if (data) setDesfase(new Date(data).getTime() - (t0 + t1) / 2);
  }, []);

  useEffect(() => {
    if (!sesionId) return;
    const sb = supabaseNavegador();
    recargar();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- asíncrona: actualiza al volver del servidor
    sincronizarReloj();
    let canal = sb.channel(`sesion:${sesionId}:${Math.random().toString(36).slice(2)}`);
    canal = canal.on("postgres_changes", { event: "*", schema: "public", table: "sesiones", filter: `id=eq.${sesionId}` }, recargar);
    for (const t of TABLAS_CON_SESION) {
      canal = canal.on("postgres_changes", { event: "*", schema: "public", table: t, filter: `sesion_id=eq.${sesionId}` }, recargar);
    }
    for (const t of TABLAS_SIN_SESION) {
      canal = canal.on("postgres_changes", { event: "*", schema: "public", table: t }, recargar);
    }
    canal.subscribe((estado) => {
      if (estado === "SUBSCRIBED") {
        setConexion("en_vivo");
        recargar(); // resincroniza lo ocurrido durante la desconexión
      } else if (estado === "CHANNEL_ERROR" || estado === "TIMED_OUT" || estado === "CLOSED") {
        setConexion("reconectando");
      }
    });
    const alVolver = () => {
      if (document.visibilityState === "visible") { recargar(); sincronizarReloj(); }
    };
    document.addEventListener("visibilitychange", alVolver);
    window.addEventListener("online", alVolver);
    // Red de seguridad: refresco periódico liviano.
    const intervalo = setInterval(recargar, 30_000);
    return () => {
      document.removeEventListener("visibilitychange", alVolver);
      window.removeEventListener("online", alVolver);
      clearInterval(intervalo);
      sb.removeChannel(canal);
    };
  }, [sesionId, recargar, sincronizarReloj]);

  return { datos, error, conexion, desfase, recargar };
}

/* ------------------------------------------------------------------ */
/* Derivados                                                           */
/* ------------------------------------------------------------------ */

export function useAhora(desfase: number, cadaMs = 1000) {
  const [ahora, setAhora] = useState(() => Date.now() + desfase);
  useEffect(() => {
    const t = setInterval(() => setAhora(Date.now() + desfase), cadaMs);
    return () => clearInterval(t);
  }, [desfase, cadaMs]);
  return ahora;
}

export function useDerivados(d: DatosSesion | null, ahoraServidor: number) {
  return useMemo(() => {
    if (!d) return null;
    const presente = new Map(d.asistencia.map((a) => [a.miembro_id, a.presente]));
    const presidencia = d.padron.find((p) => p.es_presidencia) ?? null;
    const quorum: Quorum = calcularQuorum({
      reglamento: d.reglamento,
      totalCuerpo: d.padron.length,
      presentes: d.asistencia.filter((a) => a.presente).length,
      presidenciaPresente: !!presidencia && !!presente.get(presidencia.miembro_id),
    });
    const limite = d.reglamento.segundosSinConexion * 1000;
    const disp = new Map(d.dispositivos.map((x) => [x.miembro_id, x]));
    const conectado = (miembroId: string) => {
      const x = disp.get(miembroId);
      return !!x && ahoraServidor - new Date(x.ultimo_latido).getTime() < limite;
    };
    const votacionAbierta = d.votaciones.find((v) => v.estado === "abierta") ?? null;
    const ultimaCerrada = [...d.votaciones].reverse().find((v) => v.estado === "cerrada") ?? null;
    const itemActual = d.items.find((i) => i.id === d.sesion.item_actual_id) ?? null;
    const cuartoAbierto = d.cuartos.find((c) => !c.fin) ?? null;
    const votaron = new Set(d.participacion.map((p) => p.miembro_id));
    const bloques = agruparPorBloque(d.padron);
    return { presente, presidencia, quorum, conectado, votacionAbierta, ultimaCerrada, itemActual, cuartoAbierto, votaron, bloques, disp };
  }, [d, ahoraServidor]);
}

export function agruparPorBloque(padron: Padron[]) {
  const grupos: { nombre: string; color: string; miembros: Padron[] }[] = [];
  for (const p of padron) {
    const nombre = p.bloque_nombre ?? "Sin bloque";
    let g = grupos.find((x) => x.nombre === nombre);
    if (!g) grupos.push((g = { nombre, color: p.bloque_color ?? "#8a93a6", miembros: [] }));
    g.miembros.push(p);
  }
  return grupos;
}

export function tituloItem(i: Pick<Item, "titulo" | "expediente"> | null | undefined) {
  if (!i) return "";
  return i.titulo || i.expediente?.caratula || "";
}
