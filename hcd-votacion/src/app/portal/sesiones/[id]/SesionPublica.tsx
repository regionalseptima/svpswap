"use client";

import Link from "next/link";
import { useState } from "react";
import { Cuenta } from "@/components/envivo/Cuenta";
import { IndicadorQuorum } from "@/components/envivo/Quorum";
import { TarjetaResultado } from "@/components/envivo/Resultado";
import { Leyenda, Tablero, type EstadoCelda } from "@/components/envivo/Tablero";
import { EstadoSesion } from "@/components/EstadoSesion";
import { ESTADO_ITEM, MOTIVO, OPCION, fecha, horaCorta, nombreSesion } from "@/lib/etiquetas";
import { useVotosEnVivo } from "@/lib/envivo/publico";
import { leerRegla } from "@/lib/envivo/reglas";
import { tituloItem, useAhora, useDerivados, useSesionEnVivo, type DatosSesion, type Votacion } from "@/lib/envivo/useSesionEnVivo";
import { etiquetaRegla, type Resultado } from "@/lib/reglamento";

type Derivados = NonNullable<ReturnType<typeof useDerivados>>;

export function SesionPublica({ sesionId }: { sesionId: string }) {
  const { datos, error, conexion, desfase } = useSesionEnVivo(sesionId, { eventos: 300 });
  const ahora = useAhora(desfase, 1000);
  const der = useDerivados(datos, ahora);
  const votosVivos = useVotosEnVivo(datos, der?.votacionAbierta ?? null);
  const [pestaña, setPestaña] = useState<"votaciones" | "orden" | "asistencia" | "registro">("votaciones");

  if (error) return <p className="text-negativo">{error}</p>;
  if (!datos || !der) return <p className="text-texto-2">Cargando…</p>;
  const s = datos.sesion;
  const enCurso = s.estado === "abierta" || s.estado === "cuarto_intermedio";
  const cerradas = datos.votaciones.filter((v) => v.estado === "cerrada").reverse();

  return (
    <div className="space-y-8">
      <header className="space-y-2">
        <Link href="/portal/sesiones" className="text-xs font-semibold text-acento">← Sesiones</Link>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-semibold tracking-[-0.02em] md:text-3xl">{nombreSesion(s)}</h1>
          <EstadoSesion estado={s.estado} />
          {enCurso && (
            <span className="flex items-center gap-1.5 text-xs text-texto-2">
              <span className={`size-1.5 rounded-full ${conexion === "en_vivo" ? "punto-vivo bg-afirmativo" : "bg-abstencion"}`} />
              {conexion === "en_vivo" ? "Actualización en vivo" : "Reconectando…"}
            </span>
          )}
        </div>
        <p className="text-texto-2">
          {fecha(s.fecha)}
          {s.abierta_en && ` · Abierta ${horaCorta(s.abierta_en)} h`}
          {s.levantada_en && ` · Levantada ${horaCorta(s.levantada_en)} h`}
          {s.titulo && ` · ${s.titulo}`}
        </p>
        <div className="flex flex-wrap gap-2 pt-1">
          {s.estado === "levantada" && <a className="boton-secundario" href={`/api/acta/${s.id}`} target="_blank">Acta en PDF</a>}
          <a className="boton-secundario" href={`/api/exportar/${s.id}?formato=xlsx`}>Excel</a>
          <a className="boton-secundario" href={`/api/exportar/${s.id}?formato=csv`}>CSV</a>
          {enCurso && <Link className="boton-secundario" href={`/pantalla/${s.id}`} target="_blank">Pantalla completa ↗</Link>}
        </div>
      </header>

      {enCurso && (
        <section className="grid gap-4 md:grid-cols-[1fr_1.4fr]">
          <div className="tarjeta p-4"><IndicadorQuorum quorum={der.quorum} total={datos.padron.length} /></div>
          <div className="tarjeta p-4">
            {s.estado === "cuarto_intermedio" ? (
              <p><b>Cuarto intermedio</b> desde las {der.cuartoAbierto ? horaCorta(der.cuartoAbierto.inicio) : ""} h. {der.cuartoAbierto?.motivo}</p>
            ) : der.itemActual ? (
              <>
                <p className="text-xs font-semibold tracking-wide text-acento uppercase">En tratamiento</p>
                <p className="mt-1">
                  {der.itemActual.expediente && (
                    <Link href={`/portal/expedientes/${der.itemActual.expediente.id}`} className="mr-2 font-mono font-semibold hover:underline">
                      {der.itemActual.expediente.numero}
                    </Link>
                  )}
                  {tituloItem(der.itemActual)}
                </p>
              </>
            ) : (
              <p className="text-texto-2">Sin asunto en tratamiento.</p>
            )}
          </div>
        </section>
      )}

      {der.votacionAbierta && <VotacionEnCurso datos={datos} der={der} v={der.votacionAbierta} ahora={ahora} votosVivos={votosVivos} />}

      <nav className="flex gap-5 border-b border-linea text-sm font-medium">
        {([
          ["votaciones", `Votaciones (${cerradas.length})`],
          ["orden", "Orden del día"],
          ["asistencia", "Asistencia"],
          ["registro", "Registro"],
        ] as const).map(([k, t]) => (
          <button key={k} onClick={() => setPestaña(k)} className={`-mb-px border-b-2 pb-2.5 ${pestaña === k ? "border-tinta-900" : "border-transparent text-texto-2 hover:text-texto"}`}>
            {t}
          </button>
        ))}
      </nav>

      {pestaña === "votaciones" && (
        <section className="space-y-6">
          {cerradas.length === 0 && <p className="text-texto-2">Todavía no hay votaciones cerradas.</p>}
          {cerradas.map((v) => <VotacionCerrada key={v.id} datos={datos} der={der} v={v} />)}
        </section>
      )}
      {pestaña === "orden" && <OrdenPublico datos={datos} der={der} />}
      {pestaña === "asistencia" && <AsistenciaPublica datos={datos} der={der} />}
      {pestaña === "registro" && (
        <ol className="tarjeta divide-y divide-linea text-sm">
          {datos.eventos.length === 0 && <li className="p-4 text-texto-2">Sin eventos.</li>}
          {datos.eventos.map((e) => (
            <li key={e.id} className="flex gap-3 px-4 py-2.5">
              <span className="shrink-0 font-mono text-xs text-texto-2 tabular-nums">{horaCorta(e.ocurrido_en)}</span>
              <span className="min-w-0 flex-1">{e.descripcion}</span>
              <span className="hidden shrink-0 font-mono text-[10px] text-texto-2/70 md:block" title="Hash encadenado del evento">{e.hash.slice(0, 10)}</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

function VotacionEnCurso({ datos, der, v, ahora, votosVivos }: { datos: DatosSesion; der: Derivados; v: Votacion; ahora: number; votosVivos: Map<string, string> | null }) {
  const soloDesempate = datos.reglamento.presidencia.voto === "solo_desempate";
  const habilitados = datos.padron.filter((p) => der.presente.get(p.miembro_id) && !(soloDesempate && p.es_presidencia));
  const votaron = habilitados.filter((p) => der.votaron.has(p.miembro_id)).length;
  const estadoDe = (id: string): EstadoCelda => {
    if (!der.presente.get(id)) return "ausente";
    if (soloDesempate && der.presidencia?.miembro_id === id) return "preside";
    const x = votosVivos?.get(id);
    if (x) return x as EstadoCelda;
    return der.votaron.has(id) ? "voto" : "pendiente";
  };
  return (
    <section className="aparecer tarjeta overflow-hidden">
      <div className="bg-tinta-950 p-5 text-white">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-2 text-xs font-semibold tracking-wide text-red-300 uppercase">
            <span className="punto-vivo size-2 rounded-full bg-negativo" /> Votación {v.numero} en curso
          </span>
          <Cuenta cierraEn={v.cierra_en} ahora={ahora} className="text-xl" />
        </div>
        <h2 className="mt-2 text-xl font-semibold">{v.titulo}</h2>
        <p className="mt-1 text-sm text-tinta-200">{etiquetaRegla(leerRegla(v.regla))} · {votaron} de {habilitados.length} votaron</p>
      </div>
      <div className="space-y-3 p-5">
        <p className="text-sm text-texto-2">
          {votosVivos ? "Esta sesión publica los votos en vivo." : "Se muestra quién votó. El sentido de cada voto se publica al cierre."}
        </p>
        <Tablero grupos={der.bloques} estadoDe={estadoDe} />
        <Leyenda estados={votosVivos ? ["afirmativo", "negativo", "abstencion", "pendiente", "ausente"] : ["voto", "pendiente", "ausente", "preside"]} />
      </div>
    </section>
  );
}

function VotacionCerrada({ datos, der, v }: { datos: DatosSesion; der: Derivados; v: Votacion }) {
  const [abierta, setAbierta] = useState(false);
  const res = v.resultado as unknown as Resultado | null;
  const nominales = datos.nominales.filter((n) => n.votacion_id === v.id);
  const porId = new Map(nominales.map((n) => [n.miembro_id, n]));
  const estadoDe = (id: string): EstadoCelda => {
    const n = porId.get(id);
    if (!n || n.motivo === "ausente") return "ausente";
    if (n.motivo === "presidencia") return "preside";
    if (n.motivo === "sin_conexion") return "sin_conexion";
    if (!n.opcion || n.motivo === "no_voto") return "no_voto";
    return n.opcion as EstadoCelda;
  };
  return (
    <article className="space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="font-semibold">
          <span className="text-texto-2">Votación {v.numero} · {v.cerrada_en ? horaCorta(v.cerrada_en) : ""} h · </span>
          {v.titulo}
        </h3>
        <button className="text-sm font-semibold text-acento" onClick={() => setAbierta(!abierta)}>
          {abierta ? "Ocultar detalle nominal" : "Ver cómo votó cada concejal"}
        </button>
      </div>
      {res ? <TarjetaResultado resultado={res} /> : <p className="text-sm text-texto-2">Resultado en proceso.</p>}
      {abierta && (
        <div className="tarjeta space-y-4 p-4">
          <Tablero grupos={der.bloques} estadoDe={estadoDe} />
          <Leyenda estados={["afirmativo", "negativo", "abstencion", "no_voto", "sin_conexion", "ausente", "preside"]} />
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-texto-2">
              <tr><th className="py-1.5">Concejal</th><th>Bloque</th><th>Voto</th><th>Computado</th></tr>
            </thead>
            <tbody className="divide-y divide-linea">
              {nominales.sort((a, b) => a.apellido.localeCompare(b.apellido)).map((n) => (
                <tr key={n.miembro_id}>
                  <td className="py-1.5"><Link href={`/portal/concejales/${n.miembro_id}`} className="hover:underline">{n.apellido}, {n.nombre}</Link></td>
                  <td className="text-texto-2">{n.bloque_nombre}</td>
                  <td>{n.opcion ? OPCION[n.opcion] : "—"}</td>
                  <td className="text-texto-2">{n.computado ? "Sí" : n.motivo ? MOTIVO[n.motivo] : "No"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </article>
  );
}

function OrdenPublico({ datos, der }: { datos: DatosSesion; der: Derivados }) {
  return (
    <section className="space-y-4">
      {datos.secciones.map((sec) => (
        <div key={sec.id} className="tarjeta overflow-hidden">
          <h3 className="border-b border-linea bg-papel/60 px-4 py-2 text-sm font-semibold">{sec.titulo}</h3>
          <ul className="divide-y divide-linea">
            {datos.items.filter((i) => i.seccion_id === sec.id).map((i) => (
              <li key={i.id} className={`flex flex-wrap items-baseline gap-x-3 gap-y-1 px-4 py-2.5 ${der.itemActual?.id === i.id ? "bg-acento-claro/60" : ""}`}>
                {i.expediente && (
                  <Link href={`/portal/expedientes/${i.expediente.id}`} className="font-mono text-sm font-semibold hover:underline">{i.expediente.numero}</Link>
                )}
                <span className="min-w-0 flex-1">{tituloItem(i)}</span>
                <span className="text-xs font-semibold text-texto-2">{ESTADO_ITEM[i.estado]}</span>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}

function AsistenciaPublica({ datos, der }: { datos: DatosSesion; der: Derivados }) {
  return (
    <section className="grid gap-6 md:grid-cols-[1fr_1fr]">
      <div className="space-y-3">
        <div className="tarjeta p-4"><IndicadorQuorum quorum={der.quorum} total={datos.padron.length} /></div>
        <Tablero grupos={der.bloques} estadoDe={(id) => (der.presente.get(id) ? "voto" : "ausente")} compacto />
        <p className="text-xs text-texto-2">Oscuro: presente · claro: ausente</p>
      </div>
      <div>
        <h3 className="titulo-seccion mb-3">Ingresos y retiros</h3>
        <ol className="tarjeta divide-y divide-linea text-sm">
          {datos.movimientos.length === 0 && <li className="p-4 text-texto-2">Sin movimientos registrados.</li>}
          {datos.movimientos.map((m) => {
            const p = datos.padron.find((x) => x.miembro_id === m.miembro_id);
            return (
              <li key={m.id} className="flex gap-3 px-4 py-2">
                <span className="font-mono text-xs text-texto-2 tabular-nums">{horaCorta(m.hora)}</span>
                <span>{p ? `${p.apellido}, ${p.nombre}` : ""} — {m.tipo === "ingreso" ? "ingresa" : "se retira"}{m.motivo ? ` (${m.motivo})` : ""}</span>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
