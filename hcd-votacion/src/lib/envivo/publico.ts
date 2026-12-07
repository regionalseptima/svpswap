"use client";

import { useEffect, useState } from "react";
import { supabaseNavegador } from "@/lib/supabase/cliente";
import type { DatosSesion, Votacion } from "./useSesionEnVivo";

/**
 * Votos de una votación abierta, solo si el reglamento de la sesión dice
 * tablero "en_vivo" (la base lo vuelve a controlar en votos_en_vivo).
 */
export function useVotosEnVivo(datos: DatosSesion | null, v: Votacion | null) {
  const [votos, setVotos] = useState<Map<string, string>>(new Map());
  const habilitado = !!v && datos?.reglamento.tableroPublico === "en_vivo";
  const marca = datos?.participacion.length ?? 0;
  useEffect(() => {
    if (!habilitado || !v) return;
    let vivo = true;
    supabaseNavegador()
      .rpc("votos_en_vivo", { p_votacion: v.id })
      .then(({ data }) => {
        if (vivo) setVotos(new Map((data ?? []).map((x) => [x.miembro_id, x.opcion])));
      });
    return () => { vivo = false; };
  }, [habilitado, v, marca]);
  return habilitado ? votos : null;
}

/** Qué conviene mostrar en una pantalla pública según lo último que pasó. */
export function foco(datos: DatosSesion): "votacion" | "resultado" | "asunto" | "nada" {
  if (datos.votaciones.some((x) => x.estado === "abierta")) return "votacion";
  const ultimo = datos.eventos.find((e) => ["en_tratamiento", "resultado", "votacion_cerrada", "votacion_anulada"].includes(e.tipo));
  const cerrada = [...datos.votaciones].reverse().find((x) => x.estado === "cerrada");
  if (cerrada && ultimo && ultimo.tipo !== "en_tratamiento" && ultimo.tipo !== "votacion_anulada") return "resultado";
  if (datos.sesion.item_actual_id) return "asunto";
  return cerrada ? "resultado" : "nada";
}

export function useNombreCuerpo() {
  const [nombre, setNombre] = useState<{ nombre: string; localidad: string } | null>(null);
  useEffect(() => {
    supabaseNavegador().from("cuerpo").select("nombre, localidad").maybeSingle().then(({ data }) => setNombre(data));
  }, []);
  return nombre;
}
