"use client";

import { useState } from "react";
import { Aviso } from "@/components/Aviso";
import { IndicadorQuorum, PuntoConexion } from "@/components/envivo/Quorum";
import { PuntoColor } from "@/components/Formulario";
import { horaCorta } from "@/lib/etiquetas";
import { rpc } from "@/lib/envivo/rpc";
import { useAhora, useDerivados, useSesionEnVivo } from "@/lib/envivo/useSesionEnVivo";

/** Llamado a lista y corrección de asistencia en vivo (Secretaría o Presidencia). */
export function AsistenciaEnVivo({ sesionId }: { sesionId: string }) {
  const { datos, error, conexion, desfase } = useSesionEnVivo(sesionId);
  const ahora = useAhora(desfase, 5000);
  const der = useDerivados(datos, ahora);
  const [falla, setFalla] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState<string | null>(null);

  if (error) return <Aviso>{error}</Aviso>;
  if (!datos || !der) return <p className="text-texto-2">Cargando…</p>;
  const finalizada = datos.sesion.estado === "levantada";
  const enCurso = datos.sesion.estado === "abierta" || datos.sesion.estado === "cuarto_intermedio";

  async function cambiar(miembroId: string, presente: boolean) {
    let motivo: string | null = null;
    if (enCurso) {
      motivo = prompt(presente ? "Motivo del ingreso (opcional)" : "Motivo del retiro (opcional)", "");
      if (motivo === null) return;
    }
    setOcupado(miembroId);
    const r = await rpc("marcar_asistencia", { p_sesion: sesionId, p_miembro: miembroId, p_presente: presente, p_motivo: motivo ?? undefined });
    setOcupado(null);
    setFalla(r.ok ? null : r.error);
  }

  const presentes = datos.padron.filter((p) => der.presente.get(p.miembro_id)).length;
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <section className="min-w-0 space-y-4">
        <div className="tarjeta p-4">
          <IndicadorQuorum quorum={der.quorum} total={datos.padron.length} />
          <p className="mt-3 flex items-center gap-2 text-xs text-texto-2">
            <span className={`size-1.5 rounded-full ${conexion === "en_vivo" ? "punto-vivo bg-afirmativo" : "bg-abstencion"}`} />
            {conexion === "en_vivo" ? "En vivo" : "Reconectando…"} · {presentes} presentes · los cambios de los celulares aparecen solos
          </p>
        </div>
        {falla && <Aviso>{falla}</Aviso>}
        {der.bloques.map((g) => (
          <div key={g.nombre} className="tarjeta overflow-hidden">
            <div className="flex items-center gap-2 border-b border-linea bg-papel/60 px-4 py-2">
              <PuntoColor color={g.color} className="size-3" />
              <span className="text-sm font-semibold">{g.nombre}</span>
            </div>
            <ul className="divide-y divide-linea">
              {g.miembros.map((p) => {
                const a = datos.asistencia.find((x) => x.miembro_id === p.miembro_id);
                const presente = !!a?.presente;
                const conectado = der.conectado(p.miembro_id);
                return (
                  <li key={p.miembro_id} className="flex items-center gap-3 px-4 py-2.5">
                    <PuntoConexion conectado={conectado} />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-medium">
                        {p.apellido}, {p.nombre}
                        {p.es_presidencia && <span className="ml-2 rounded bg-tinta-900 px-1.5 py-0.5 text-[10px] font-bold text-white uppercase">Preside</span>}
                      </div>
                      <div className="text-xs text-texto-2">
                        {presente
                          ? `Presente${a?.origen === "concejal" ? " (desde su celular)" : a?.origen ? ` (marcado por ${a.origen})` : ""} · ${horaCorta(a!.actualizado_en)}`
                          : a?.origen && a.origen !== "sistema" ? `Ausente · ${horaCorta(a.actualizado_en)}${a.motivo ? ` · ${a.motivo}` : ""}` : "Sin registrar"}
                        {presente && !conectado && " · sin conexión"}
                      </div>
                    </div>
                    <div role="group" aria-label="Asistencia" className="flex rounded-lg bg-papel-2 p-0.5 text-xs font-semibold">
                      <button
                        disabled={finalizada || ocupado === p.miembro_id}
                        onClick={() => !presente && cambiar(p.miembro_id, true)}
                        className={`presionable rounded-md px-3 py-1.5 ${presente ? "bg-afirmativo text-white" : "text-texto-2"}`}
                      >
                        Presente
                      </button>
                      <button
                        disabled={finalizada || ocupado === p.miembro_id}
                        onClick={() => presente && cambiar(p.miembro_id, false)}
                        className={`presionable rounded-md px-3 py-1.5 ${!presente ? "bg-white text-texto shadow-sm" : "text-texto-2"}`}
                      >
                        Ausente
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </section>
      <aside>
        <h2 className="titulo-seccion mb-3">Ingresos y retiros</h2>
        <ol className="tarjeta divide-y divide-linea text-sm">
          {[...datos.movimientos].reverse().map((m) => {
            const p = datos.padron.find((x) => x.miembro_id === m.miembro_id);
            return (
              <li key={m.id} className="flex gap-3 px-4 py-2.5">
                <span className="w-11 shrink-0 tabular-nums text-texto-2">{horaCorta(m.hora)}</span>
                <span className="min-w-0">
                  <b className={m.tipo === "ingreso" ? "text-afirmativo" : "text-negativo"}>{m.tipo === "ingreso" ? "Ingresa" : "Se retira"}</b>{" "}
                  {p ? `${p.apellido}, ${p.nombre}` : ""}
                  {m.motivo && <span className="block text-xs text-texto-2">{m.motivo}</span>}
                </span>
              </li>
            );
          })}
          {!datos.movimientos.length && <li className="px-4 py-3 text-texto-2">Se registran desde que se abre la sesión.</li>}
        </ol>
      </aside>
    </div>
  );
}
