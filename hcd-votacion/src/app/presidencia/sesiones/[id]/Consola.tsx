"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { cerrarVotacion, desempatar, recalcular } from "@/app/presidencia/acciones";
import { AsistenciaEnVivo } from "@/app/secretaria/sesiones/[id]/AsistenciaEnVivo";
import { Aviso } from "@/components/Aviso";
import { Cuenta, segundosRestantes } from "@/components/envivo/Cuenta";
import { IndicadorQuorum } from "@/components/envivo/Quorum";
import { TarjetaResultado } from "@/components/envivo/Resultado";
import { Leyenda, Tablero, type EstadoCelda } from "@/components/envivo/Tablero";
import { EstadoSesion } from "@/components/EstadoSesion";
import { ESTADO_ITEM, OPCION, TIPO_MOCION, horaCorta, nombreSesion } from "@/lib/etiquetas";
import { leerRegla, reglaDeItem } from "@/lib/envivo/reglas";
import { rpc } from "@/lib/envivo/rpc";
import {
  tituloItem,
  useAhora,
  useDerivados,
  useSesionEnVivo,
  type DatosSesion,
  type Item,
  type Votacion,
} from "@/lib/envivo/useSesionEnVivo";
import { etiquetaRegla, type Opcion, type Resultado } from "@/lib/reglamento";
import { DialogoMocion, DialogoVotacion, type PedidoVotacion } from "./Dialogos";

type Derivados = NonNullable<ReturnType<typeof useDerivados>>;

export function Consola({ sesionId }: { sesionId: string }) {
  const { datos, error, conexion, desfase } = useSesionEnVivo(sesionId, { eventos: 40 });
  const ahora = useAhora(desfase, 500);
  const der = useDerivados(datos, ahora);
  const [vista, setVista] = useState<"conduccion" | "asistencia">("conduccion");
  const [falla, setFalla] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [pedido, setPedido] = useState<PedidoVotacion | null>(null);
  const [mocionAbierta, setMocionAbierta] = useState(false);

  /** Ejecuta una acción mostrando su error, si lo hay. */
  const hacer = useCallback(async (f: () => Promise<{ ok: boolean; error?: string }>) => {
    setOcupado(true);
    setFalla(null);
    const r = await f();
    setOcupado(false);
    if (!r.ok) setFalla(r.error ?? "No se pudo completar la acción.");
    return r.ok;
  }, []);

  // Cierre automático al terminar el temporizador.
  const cerrando = useRef<string | null>(null);
  const v = der?.votacionAbierta ?? null;
  const resta = v ? segundosRestantes(v.cierra_en, ahora) : null;
  useEffect(() => {
    if (v && resta === 0 && cerrando.current !== v.id) {
      cerrando.current = v.id;
      hacer(() => cerrarVotacion(v.id)).then((ok) => { if (!ok) cerrando.current = null; });
    }
  }, [v, resta, hacer]);

  if (error) return <div className="p-8"><Aviso>{error}</Aviso></div>;
  if (!datos || !der) return <p className="p-8 text-texto-2">Cargando la sesión…</p>;
  const { sesion } = datos;

  return (
    <>
      <header className="material sticky top-0 z-20 border-b border-linea/70 px-5 py-3 md:px-8">
        <Link href="/presidencia" className="text-xs font-semibold text-acento">← Sesiones</Link>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 flex-wrap items-center gap-3">
            <h1 className="text-xl font-semibold tracking-[-0.015em]">{nombreSesion(sesion)}</h1>
            <EstadoSesion estado={sesion.estado} />
            <span className="flex items-center gap-1.5 text-xs text-texto-2">
              <span className={`size-1.5 rounded-full ${conexion === "en_vivo" ? "punto-vivo bg-afirmativo" : "bg-abstencion"}`} />
              {conexion === "en_vivo" ? "En vivo" : "Reconectando…"}
            </span>
          </div>
          <AccionesSesion datos={datos} der={der} ocupado={ocupado} hacer={hacer} />
        </div>
        <nav className="-mb-3 mt-2 flex gap-5 text-sm font-medium">
          {(["conduccion", "asistencia"] as const).map((x) => (
            <button
              key={x}
              onClick={() => setVista(x)}
              className={`border-b-2 pb-2 ${vista === x ? "border-tinta-900 text-texto" : "border-transparent text-texto-2 hover:text-texto"}`}
            >
              {x === "conduccion" ? "Conducción" : "Asistencia"}
            </button>
          ))}
          <Link href={`/pantalla/${sesionId}`} target="_blank" className="ml-auto pb-2 text-texto-2 hover:text-texto">Pantalla del recinto ↗</Link>
        </nav>
      </header>

      <div className="p-5 md:p-8">
        {falla && <div className="mb-4"><Aviso>{falla}</Aviso></div>}
        {vista === "asistencia" ? (
          <AsistenciaEnVivo sesionId={sesionId} />
        ) : (
          <div className="grid gap-6 xl:grid-cols-[minmax(0,320px)_minmax(0,1fr)_minmax(0,300px)]">
            <OrdenDelDia datos={datos} der={der} ocupado={ocupado} hacer={hacer} />
            <div className="min-w-0 space-y-6">
              {v ? (
                <VotacionAbierta datos={datos} der={der} v={v} ahora={ahora} ocupado={ocupado} hacer={hacer} />
              ) : (
                <>
                  <AsuntoActual datos={datos} der={der} ocupado={ocupado} hacer={hacer} onVotar={setPedido} onMocion={() => setMocionAbierta(true)} />
                  <Mociones datos={datos} der={der} ocupado={ocupado} hacer={hacer} onVotar={setPedido} />
                  {der.ultimaCerrada && <UltimaVotacion datos={datos} der={der} v={der.ultimaCerrada} ocupado={ocupado} hacer={hacer} />}
                </>
              )}
            </div>
            <aside className="min-w-0 space-y-6">
              <div className="tarjeta p-4">
                <IndicadorQuorum quorum={der.quorum} total={datos.padron.length} />
              </div>
              <Eventos datos={datos} />
            </aside>
          </div>
        )}
      </div>

      {pedido && <DialogoVotacion sesionId={sesionId} pedido={pedido} onCerrar={() => setPedido(null)} />}
      {mocionAbierta && <DialogoMocion datos={datos} itemId={der.itemActual?.id ?? null} onCerrar={() => setMocionAbierta(false)} />}
    </>
  );
}

type Hacer = (f: () => Promise<{ ok: boolean; error?: string }>) => Promise<boolean>;
interface Props {
  datos: DatosSesion;
  der: Derivados;
  ocupado: boolean;
  hacer: Hacer;
}

function AccionesSesion({ datos, der, ocupado, hacer }: Props) {
  const id = datos.sesion.id;
  switch (datos.sesion.estado) {
    case "convocada":
      return (
        <button
          className="boton-primario"
          disabled={ocupado || !der.quorum.hay}
          title={der.quorum.hay ? "" : "Se necesita quórum para abrir la sesión"}
          onClick={() => hacer(() => rpc("abrir_sesion", { p_sesion: id }))}
        >
          Abrir la sesión
        </button>
      );
    case "abierta":
      return (
        <div className="flex gap-2">
          <button
            className="boton-secundario"
            disabled={ocupado || !!der.votacionAbierta}
            onClick={() => {
              const motivo = prompt("Motivo del cuarto intermedio (opcional)", "");
              if (motivo !== null) hacer(() => rpc("pasar_a_cuarto_intermedio", { p_sesion: id, p_motivo: motivo }));
            }}
          >
            Cuarto intermedio
          </button>
          <button
            className="boton-peligro"
            disabled={ocupado || !!der.votacionAbierta}
            onClick={() => confirm("¿Levantar la sesión? No se puede deshacer.") && hacer(() => rpc("levantar_sesion", { p_sesion: id }))}
          >
            Levantar la sesión
          </button>
        </div>
      );
    case "cuarto_intermedio":
      return (
        <div className="flex gap-2">
          <button className="boton-primario" disabled={ocupado} onClick={() => hacer(() => rpc("reanudar_sesion", { p_sesion: id }))}>
            Reanudar la sesión
          </button>
          <button
            className="boton-peligro"
            disabled={ocupado}
            onClick={() => confirm("¿Levantar la sesión? No se puede deshacer.") && hacer(() => rpc("levantar_sesion", { p_sesion: id }))}
          >
            Levantar
          </button>
        </div>
      );
    default:
      return (
        <div className="flex gap-2">
          <a className="boton-secundario" href={`/api/acta/${id}`} target="_blank">Acta (PDF)</a>
        </div>
      );
  }
}

const TONO_ITEM: Record<string, string> = {
  aprobado: "text-afirmativo",
  aprobado_en_general: "text-afirmativo",
  rechazado: "text-negativo",
  en_tratamiento: "text-acento",
  vuelta_a_comision: "text-[#7a4f0f]",
  con_preferencia: "text-[#7a4f0f]",
};

function OrdenDelDia({ datos, der, ocupado, hacer }: Props) {
  const enCurso = datos.sesion.estado === "abierta";
  const numero = new Map(
    datos.secciones.flatMap((s) => datos.items.filter((i) => i.seccion_id === s.id)).map((i, k) => [i.id, k + 1]),
  );
  return (
    <section className="min-w-0">
      <h2 className="titulo-seccion mb-3">Orden del día</h2>
      <div className="space-y-4">
        {datos.secciones.map((s) => {
          const items = datos.items.filter((i) => i.seccion_id === s.id);
          return (
            <div key={s.id} className="tarjeta overflow-hidden">
              <h3 className="border-b border-linea bg-papel/60 px-3.5 py-2 text-sm font-semibold">{s.titulo}</h3>
              {items.length === 0 ? (
                <p className="px-3.5 py-3 text-sm text-texto-2">Sin asuntos.</p>
              ) : (
                <ol className="divide-y divide-linea">
                  {items.map((i) => {
                    const actual = der.itemActual?.id === i.id;
                    return (
                      <li key={i.id} className={`px-3.5 py-2.5 ${actual ? "bg-acento-claro/60" : ""}`}>
                        <div className="flex items-start gap-2.5">
                          <span className="mt-0.5 w-5 shrink-0 text-right text-sm font-semibold tabular-nums text-texto-2">{numero.get(i.id)}.</span>
                          <div className="min-w-0 flex-1">
                            {i.expediente && <div className="font-mono text-[13px] font-semibold">{i.expediente.numero}</div>}
                            <p className="line-clamp-2 text-sm leading-snug">{tituloItem(i)}</p>
                            <div className="mt-1 flex items-center justify-between gap-2">
                              <span className={`text-xs font-semibold ${TONO_ITEM[i.estado] ?? "text-texto-2"}`}>{ESTADO_ITEM[i.estado]}</span>
                              {enCurso && !actual && !der.votacionAbierta && (
                                <button
                                  className="text-xs font-semibold text-acento hover:underline disabled:opacity-50"
                                  disabled={ocupado}
                                  onClick={() => hacer(() => rpc("poner_en_tratamiento", { p_item: i.id }))}
                                >
                                  Tratar →
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ol>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}

function AsuntoActual({
  datos,
  der,
  ocupado,
  hacer,
  onVotar,
  onMocion,
}: Props & { onVotar: (p: PedidoVotacion) => void; onMocion: () => void }) {
  const it = der.itemActual;
  const enCurso = datos.sesion.estado === "abierta";
  if (!enCurso) {
    return (
      <div className="tarjeta p-6 text-center text-texto-2">
        {datos.sesion.estado === "convocada" && "Abrí la sesión cuando haya quórum para empezar a tratar el orden del día."}
        {datos.sesion.estado === "cuarto_intermedio" && "La sesión está en cuarto intermedio. Reanudala para seguir."}
        {datos.sesion.estado === "levantada" && "La sesión finalizó."}
      </div>
    );
  }
  if (!it) {
    return (
      <div className="tarjeta flex flex-wrap items-center justify-between gap-3 p-5">
        <p className="text-texto-2">Elegí un asunto del orden del día con “Tratar”.</p>
        <button className="boton-secundario" onClick={onMocion}>Nueva moción</button>
      </div>
    );
  }
  const regla = reglaDeItem(datos.reglamento, it);
  const articulos = datos.articulos.filter((a) => a.expediente_id === it.expediente_id);
  const votaciones = datos.votaciones.filter((x) => x.item_id === it.id && x.estado === "cerrada");
  const nombre = it.expediente ? `Expte. ${it.expediente.numero}` : "Asunto";
  const bloqueado = !der.quorum.hay || ocupado;
  const resuelto = ["aprobado", "rechazado", "retirado", "vuelta_a_comision"].includes(it.estado);
  return (
    <section className="tarjeta overflow-hidden">
      <div className="border-b border-linea p-5">
        <p className="text-xs font-semibold tracking-wide text-acento uppercase">En tratamiento</p>
        {it.expediente && <p className="mt-1 font-mono text-lg font-semibold">{it.expediente.numero}</p>}
        <h2 className="mt-0.5 text-lg leading-snug font-semibold">{tituloItem(it)}</h2>
        {it.expediente?.autor && <p className="mt-1 text-sm text-texto-2">Autor: {it.expediente.autor}</p>}
        <p className="mt-2 text-sm text-texto-2">
          Mayoría: <b className="text-texto">{etiquetaRegla(regla)}</b> · Estado: <b className="text-texto">{ESTADO_ITEM[it.estado]}</b>
        </p>
      </div>
      <div className="space-y-4 p-5">
        <div className="flex flex-wrap gap-2">
          {resuelto ? null : it.votacion_en_particular ? (
            <button
              className="boton-primario"
              disabled={bloqueado}
              onClick={() => onVotar({ modalidad: "general", titulo: `${nombre} — votación en general`, regla, itemId: it.id })}
            >
              Votar en general
            </button>
          ) : (
            <button
              className="boton-primario"
              disabled={bloqueado}
              onClick={() => onVotar({ modalidad: "unica", titulo: `${nombre} — ${tituloItem(it)}`.slice(0, 300), regla, itemId: it.id })}
            >
              Votar
            </button>
          )}
          <button className="boton-secundario" disabled={ocupado} onClick={onMocion}>Nueva moción</button>
          <select
            className="campo w-auto"
            value=""
            disabled={ocupado}
            onChange={(e) => e.target.value && hacer(() => rpc("cambiar_estado_item", { p_item: it.id, p_estado: e.target.value as never }))}
            aria-label="Cambiar el estado del asunto"
          >
            <option value="">Marcar como…</option>
            <option value="tratado">Tratado (sin votación)</option>
            <option value="retirado">Retirado</option>
            <option value="vuelta_a_comision">Vuelta a comisión</option>
            <option value="pendiente">Pendiente</option>
          </select>
        </div>
        {resuelto && <p className="text-sm text-texto-2">Asunto resuelto. Si el cuerpo aprueba una reconsideración, registrala como moción.</p>}
        {!der.quorum.hay && <Aviso tono="alerta">Sin quórum no se puede abrir una votación.</Aviso>}
        {it.votacion_en_particular && articulos.length > 0 && (
          <div>
            <h3 className="mb-2 text-sm font-semibold">Votación en particular</h3>
            <ul className="divide-y divide-linea rounded-xl border border-linea">
              {articulos.map((a) => {
                const hecha = votaciones.find((x) => x.articulo_id === a.id);
                const res = hecha?.resultado as Resultado | null | undefined;
                return (
                  <li key={a.id} className="flex items-center gap-3 px-3.5 py-2.5 text-sm">
                    <span className="w-14 shrink-0 font-semibold">Art. {a.numero}</span>
                    <span className="line-clamp-1 min-w-0 flex-1 text-texto-2">{a.texto}</span>
                    {res ? (
                      <span className={`text-xs font-semibold ${res.estado === "aprobado" ? "text-afirmativo" : "text-negativo"}`}>
                        {res.estado === "aprobado" ? "Aprobado" : res.estado === "rechazado" ? "Rechazado" : "Empate"}
                      </span>
                    ) : (
                      <button
                        className="text-xs font-semibold text-acento hover:underline disabled:opacity-50"
                        disabled={bloqueado || it.estado !== "aprobado_en_general"}
                        title={it.estado !== "aprobado_en_general" ? "Primero se aprueba en general" : ""}
                        onClick={() =>
                          onVotar({ modalidad: "particular", titulo: `${nombre} — artículo ${a.numero}`, regla, itemId: it.id, articuloId: a.id })
                        }
                      >
                        Votar →
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        )}
        {votaciones.length > 0 && (
          <div className="text-sm text-texto-2">
            Votaciones de este asunto:{" "}
            {votaciones.map((x) => `${x.numero} (${(x.resultado as Resultado | null)?.estado ?? "sin resultado"})`).join(" · ")}
          </div>
        )}
      </div>
    </section>
  );
}

function Mociones({ datos, ocupado, hacer, der, onVotar }: Props & { onVotar: (p: PedidoVotacion) => void }) {
  const pendientes = datos.mociones.filter((m) => m.estado === "propuesta");
  if (pendientes.length === 0) return null;
  const nombre = (id: string | null) => {
    const p = datos.padron.find((x) => x.miembro_id === id);
    return p ? `${p.apellido}` : null;
  };
  return (
    <section>
      <h2 className="titulo-seccion mb-3">Mociones pendientes</h2>
      <ul className="tarjeta divide-y divide-linea overflow-hidden">
        {pendientes.map((m) => {
          const regla = leerRegla(m.regla);
          return (
            <li key={m.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
              <div className="min-w-0 flex-1">
                <p className="font-semibold">
                  {TIPO_MOCION[m.tipo]}
                  {m.beneficiario_id && ` — ${nombre(m.beneficiario_id)}`}
                </p>
                <p className="text-sm text-texto-2">
                  {m.descripcion || "Sin descripción"}
                  {m.proponente_id && ` · propone ${nombre(m.proponente_id)}`} · {etiquetaRegla(regla)}
                </p>
              </div>
              <button
                className="boton-primario"
                disabled={ocupado || !der.quorum.hay || datos.sesion.estado !== "abierta"}
                onClick={() =>
                  onVotar({
                    modalidad: "mocion",
                    titulo: `${TIPO_MOCION[m.tipo]}${m.beneficiario_id ? ` (${nombre(m.beneficiario_id)})` : ""}${m.descripcion ? `: ${m.descripcion}` : ""}`.slice(0, 300),
                    regla,
                    mocionId: m.id,
                    itemId: m.item_id,
                  })
                }
              >
                Votar
              </button>
              <button className="boton-secundario" disabled={ocupado} onClick={() => hacer(() => rpc("retirar_mocion", { p_mocion: m.id }))}>
                Retirar
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function estadoAbierta(datos: DatosSesion, der: Derivados) {
  const soloDesempate = datos.reglamento.presidencia.voto === "solo_desempate";
  return (id: string): EstadoCelda => {
    if (!der.presente.get(id)) return "ausente";
    if (soloDesempate && der.presidencia?.miembro_id === id) return "preside";
    const votó = der.votaron.has(id);
    if (!der.conectado(id) && der.presidencia?.miembro_id !== id) return "sin_conexion";
    return votó ? "voto" : "pendiente";
  };
}

function VotacionAbierta({ datos, der, v, ahora, ocupado, hacer }: Props & { v: Votacion; ahora: number }) {
  const habilitados = datos.padron.filter(
    (p) => der.presente.get(p.miembro_id) && !(p.es_presidencia && datos.reglamento.presidencia.voto === "solo_desempate"),
  );
  const votaron = habilitados.filter((p) => der.votaron.has(p.miembro_id)).length;
  const presidenciaVota = datos.reglamento.presidencia.voto === "siempre" && der.presidencia && der.presente.get(der.presidencia.miembro_id);
  const requiereAut = datos.reglamento.abstencion.modo === "requiere_autorizacion";
  const [autorizar, setAutorizar] = useState("");

  return (
    <section className="tarjeta overflow-hidden">
      <div className="bg-tinta-950 p-5 text-white">
        <div className="flex items-center justify-between gap-3">
          <span className="flex items-center gap-2 text-xs font-semibold tracking-wide text-tinta-200 uppercase">
            <span className="punto-vivo size-2 rounded-full bg-negativo" /> Votación {v.numero} abierta · {horaCorta(v.abierta_en)}
          </span>
          <Cuenta cierraEn={v.cierra_en} ahora={ahora} className="text-2xl text-white" />
        </div>
        <h2 className="mt-2 text-xl leading-snug font-semibold">{v.titulo}</h2>
        <p className="mt-1 text-sm text-tinta-200">{etiquetaRegla(leerRegla(v.regla))}</p>
        <div className="mt-4 flex items-end justify-between gap-4">
          <p className="text-3xl font-semibold tabular-nums">
            {votaron}<span className="text-lg text-tinta-200"> de {habilitados.length} votaron</span>
          </p>
          <div className="flex gap-2">
            <button
              className="boton presionable bg-white text-tinta-950 hover:bg-tinta-100"
              disabled={ocupado || !der.quorum.hay}
              onClick={() => hacer(() => cerrarVotacion(v.id))}
            >
              Cerrar la votación
            </button>
            <button
              className="boton presionable border border-white/20 text-white hover:bg-white/10"
              disabled={ocupado}
              onClick={() => {
                const motivo = prompt("Motivo de la anulación");
                if (motivo !== null) hacer(() => rpc("anular_votacion", { p_votacion: v.id, p_motivo: motivo }));
              }}
            >
              Anular
            </button>
          </div>
        </div>
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full rounded-full bg-white transition-[width] duration-500 ease-[var(--ease-out)]"
            style={{ width: `${(votaron / Math.max(1, habilitados.length)) * 100}%` }}
          />
        </div>
      </div>
      <div className="space-y-4 p-5">
        {!der.quorum.hay && (
          <Aviso>Se perdió el quórum: la votación está suspendida. Esperá que se recupere o anulala.</Aviso>
        )}
        <p className="text-sm text-texto-2">
          El sentido de cada voto es secreto hasta el cierre: el tablero solo muestra quién ya votó.
        </p>
        <Tablero grupos={der.bloques} estadoDe={estadoAbierta(datos, der)} compacto />
        <Leyenda estados={["voto", "pendiente", "sin_conexion", "ausente", "preside"]} />
        {(presidenciaVota || requiereAut) && (
          <div className="grid gap-4 border-t border-linea pt-4 md:grid-cols-2">
            {presidenciaVota && (
              <div>
                <h3 className="mb-2 text-sm font-semibold">Voto de Presidencia</h3>
                <div className="flex gap-2">
                  {(["afirmativo", "negativo", "abstencion"] as Opcion[]).map((o) => (
                    <button
                      key={o}
                      className="boton-secundario"
                      disabled={ocupado}
                      onClick={() => hacer(() => rpc("emitir_voto_presidencia", { p_votacion: v.id, p_opcion: o }))}
                    >
                      {OPCION[o]}
                    </button>
                  ))}
                </div>
                {der.presidencia && der.votaron.has(der.presidencia.miembro_id) && (
                  <p className="mt-1.5 text-xs text-texto-2">Presidencia ya votó (puede cambiarlo hasta el cierre).</p>
                )}
              </div>
            )}
            {requiereAut && (
              <div>
                <h3 className="mb-2 text-sm font-semibold">Autorizar una abstención</h3>
                <div className="flex gap-2">
                  <select className="campo" value={autorizar} onChange={(e) => setAutorizar(e.target.value)}>
                    <option value="">Elegí…</option>
                    {habilitados.map((p) => <option key={p.miembro_id} value={p.miembro_id}>{p.apellido}, {p.nombre}</option>)}
                  </select>
                  <button
                    className="boton-secundario"
                    disabled={!autorizar || ocupado}
                    onClick={async () => {
                      if (await hacer(() => rpc("autorizar_abstencion", { p_sesion: datos.sesion.id, p_miembro: autorizar, p_votacion: v.id }))) setAutorizar("");
                    }}
                  >
                    Autorizar
                  </button>
                </div>
                <p className="mt-1.5 text-xs text-texto-2">Usalo si el cuerpo ya lo resolvió. Si no, registralo como moción y votala.</p>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

function UltimaVotacion({ datos, der, v, ocupado, hacer }: Props & { v: Votacion }) {
  const res = v.resultado as Resultado | null;
  const nominales = datos.nominales.filter((n) => n.votacion_id === v.id);
  const porMiembro = new Map(nominales.map((n) => [n.miembro_id, n]));
  const estadoDe = (id: string): EstadoCelda => {
    const n = porMiembro.get(id);
    if (!n) return "ausente";
    if (n.motivo === "presidencia") return "preside";
    if (n.motivo === "ausente") return "ausente";
    if (n.motivo === "sin_conexion") return "sin_conexion";
    if (n.motivo === "no_voto" || !n.opcion) return "no_voto";
    return n.opcion as EstadoCelda;
  };
  const pendienteDesempate = res?.estado === "empate" && !v.desempate;
  return (
    <section className="space-y-3">
      <h2 className="titulo-seccion">Votación {v.numero} · {v.titulo}</h2>
      {res ? (
        <TarjetaResultado resultado={res} />
      ) : (
        <Aviso tono="alerta">
          La votación se cerró pero falta registrar el resultado.{" "}
          <button className="font-semibold underline" disabled={ocupado} onClick={() => hacer(() => recalcular(v.id))}>Calcular ahora</button>
        </Aviso>
      )}
      {pendienteDesempate && (
        <div className="tarjeta flex flex-wrap items-center justify-between gap-3 border-abstencion/40 p-4">
          <p className="font-semibold">Empate: Presidencia desempata.</p>
          <div className="flex gap-2">
            <button className="boton presionable bg-afirmativo text-white" disabled={ocupado} onClick={() => hacer(() => desempatar(v.id, "afirmativo"))}>
              Por la afirmativa
            </button>
            <button className="boton presionable bg-negativo text-white" disabled={ocupado} onClick={() => hacer(() => desempatar(v.id, "negativo"))}>
              Por la negativa
            </button>
          </div>
        </div>
      )}
      <div className="tarjeta space-y-3 p-4">
        <Tablero grupos={der.bloques} estadoDe={estadoDe} compacto />
        <Leyenda estados={["afirmativo", "negativo", "abstencion", "no_voto", "sin_conexion", "ausente", "preside"]} />
      </div>
    </section>
  );
}

function Eventos({ datos }: { datos: DatosSesion }) {
  return (
    <section>
      <h2 className="titulo-seccion mb-3">Registro</h2>
      <ol className="tarjeta max-h-[60vh] divide-y divide-linea overflow-y-auto text-sm">
        {datos.eventos.length === 0 && <li className="px-3.5 py-3 text-texto-2">Sin eventos todavía.</li>}
        {datos.eventos.map((e) => (
          <li key={e.id} className="px-3.5 py-2">
            <span className="mr-2 font-mono text-xs text-texto-2 tabular-nums">{horaCorta(e.ocurrido_en)}</span>
            {e.descripcion}
          </li>
        ))}
      </ol>
    </section>
  );
}

export type { Item };
