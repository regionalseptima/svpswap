"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { salir } from "@/app/ingresar/acciones";
import { Cuenta, segundosRestantes } from "@/components/envivo/Cuenta";
import { TarjetaResultado } from "@/components/envivo/Resultado";
import { PuntoColor } from "@/components/Formulario";
import { Sello } from "@/components/Marca";
import { ESTADO_SESION, MOTIVO, OPCION, horaCorta, nombreSesion } from "@/lib/etiquetas";
import { rpc } from "@/lib/envivo/rpc";
import { leerRegla } from "@/lib/envivo/reglas";
import { tituloItem, useAhora, useDerivados, useSesionEnVivo } from "@/lib/envivo/useSesionEnVivo";
import { abstencionPermitida, etiquetaRegla, type Opcion, type Resultado } from "@/lib/reglamento";

interface Miembro {
  id: string;
  nombre: string;
  foto: string | null;
  bloque: string | null;
  color: string | null;
}

const LATIDO_MS = 10_000;

export function AppConcejal({ sesionId, miembro }: { sesionId: string | null; miembro: Miembro }) {
  const [reemplazado, setReemplazado] = useState(false);
  const [enLinea, setEnLinea] = useState(true);

  // Latido: mantiene el dispositivo "conectado" y detecta si se ingresó desde otro.
  useEffect(() => {
    let vivo = true;
    async function latir() {
      const r = await rpc("latido", {});
      if (!vivo) return;
      if (!r.ok) { setEnLinea(false); return; }
      setEnLinea(true);
      if ((r.datos as { activo?: boolean })?.activo === false) setReemplazado(true);
    }
    latir();
    const t = setInterval(latir, LATIDO_MS);
    const alVolver = () => document.visibilityState === "visible" && latir();
    document.addEventListener("visibilitychange", alVolver);
    window.addEventListener("online", latir);
    window.addEventListener("offline", () => setEnLinea(false));
    return () => {
      vivo = false;
      clearInterval(t);
      document.removeEventListener("visibilitychange", alVolver);
      window.removeEventListener("online", latir);
    };
  }, []);

  if (reemplazado) {
    return (
      <Pantalla>
        <div className="flex flex-1 flex-col items-center justify-center gap-5 px-8 text-center">
          <div className="grid size-14 place-items-center rounded-full bg-abstencion-claro text-2xl">!</div>
          <h1 className="text-2xl font-semibold tracking-[-0.02em]">Ingresaste desde otro dispositivo</h1>
          <p className="text-texto-2">
            Solo puede haber un dispositivo activo por concejal. Este quedó desconectado y no puede votar.
            Si no fuiste vos, avisá a Secretaría.
          </p>
          <form action={salir}><button className="boton-primario">Salir</button></form>
        </div>
      </Pantalla>
    );
  }

  return (
    <Pantalla>
      <Cabecera miembro={miembro} enLinea={enLinea} />
      {sesionId ? (
        <Banca sesionId={sesionId} miembro={miembro} />
      ) : (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 px-8 text-center">
          <h1 className="text-xl font-semibold">No tenés sesiones convocadas</h1>
          <p className="text-texto-2">Cuando Secretaría te incluya en el padrón de una sesión, va a aparecer acá.</p>
        </div>
      )}
    </Pantalla>
  );
}

function Pantalla({ children }: { children: React.ReactNode }) {
  return <div className="mx-auto flex min-h-dvh max-w-md flex-col bg-papel pb-[env(safe-area-inset-bottom)]">{children}</div>;
}

function Cabecera({ miembro, enLinea }: { miembro: Miembro; enLinea: boolean }) {
  return (
    <header className="sticky top-0 z-10 bg-tinta-950 px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3 text-white">
      <div className="flex items-center gap-3">
        {miembro.foto ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={miembro.foto} alt="" className="size-10 rounded-full object-cover ring-2 ring-white/15" />
        ) : (
          <Sello className="size-10" />
        )}
        <div className="min-w-0 flex-1">
          <div className="truncate font-semibold leading-tight">{miembro.nombre}</div>
          <div className="flex items-center gap-1.5 text-xs text-tinta-200">
            {miembro.bloque && <><PuntoColor color={miembro.color} className="size-2" /> {miembro.bloque}</>}
          </div>
        </div>
        <span className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${enLinea ? "bg-white/10 text-white" : "bg-negativo text-white"}`}>
          <span className={`size-1.5 rounded-full ${enLinea ? "punto-vivo bg-afirmativo" : "bg-white"}`} />
          {enLinea ? "Conectado" : "Sin conexión"}
        </span>
      </div>
    </header>
  );
}

function vibrar(ms: number | number[]) {
  try { navigator.vibrate?.(ms); } catch { /* sin soporte */ }
}

function Banca({ sesionId, miembro }: { sesionId: string; miembro: Miembro }) {
  const { datos, error, conexion, desfase, recargar } = useSesionEnVivo(sesionId, { miembroId: miembro.id });
  const ahora = useAhora(desfase, 500);
  const der = useDerivados(datos, ahora);
  const [enviando, setEnviando] = useState<Opcion | null>(null);
  const [falla, setFalla] = useState<string | null>(null);
  const [presenteEnviando, setPresenteEnviando] = useState(false);

  // Aviso táctil cuando se abre una votación.
  const ultimaAbierta = useRef<string | null>(null);
  useEffect(() => {
    const id = der?.votacionAbierta?.id ?? null;
    if (id && ultimaAbierta.current !== id && ultimaAbierta.current !== null) vibrar([60, 60, 60]);
    if (id !== ultimaAbierta.current) setFalla(null);
    ultimaAbierta.current = id ?? "";
  }, [der?.votacionAbierta?.id]);

  const votar = useCallback(
    async (opcion: Opcion) => {
      if (!der?.votacionAbierta) return;
      setEnviando(opcion);
      setFalla(null);
      vibrar(12);
      const r = await rpc("emitir_voto", { p_votacion: der.votacionAbierta.id, p_opcion: opcion });
      setEnviando(null);
      if (r.ok) { vibrar(30); recargar(); } else { setFalla(r.error); vibrar([40, 40, 40]); }
    },
    [der?.votacionAbierta, recargar],
  );

  if (error) return <p className="m-4 rounded-xl bg-negativo-claro p-4 text-negativo">{error}</p>;
  if (!datos || !der) return <p className="p-6 text-texto-2">Cargando la sesión…</p>;

  const { sesion, reglamento } = datos;
  const yo = datos.padron.find((p) => p.miembro_id === miembro.id);
  const presente = !!der.presente.get(miembro.id);
  const asistencia = datos.asistencia.find((a) => a.miembro_id === miembro.id);
  const v = der.votacionAbierta;
  const soyPresidencia = !!yo?.es_presidencia;
  const presidenciaNoVota = soyPresidencia && reglamento.presidencia.voto === "solo_desempate";
  const autorizado =
    !!v &&
    datos.autorizaciones.some(
      (a) =>
        a.miembro_id === miembro.id &&
        (a.votacion_id === v.id ||
          (a.item_id && (a.item_id === v.item_id || a.item_id === datos.mociones.find((m) => m.id === v.mocion_id)?.item_id))),
    );
  const puedeAbstenerse = abstencionPermitida(reglamento, autorizado);
  const resta = v ? segundosRestantes(v.cierra_en, ahora) : null;
  const tiempoAgotado = resta === 0;
  const elegido = (datos.miVoto?.votacion_id === v?.id ? datos.miVoto?.opcion : null) as Opcion | null;

  const ultima = der.ultimaCerrada;
  const miNominal = ultima ? datos.nominales.find((n) => n.votacion_id === ultima.id && n.miembro_id === miembro.id) : null;

  async function darPresente() {
    setPresenteEnviando(true);
    const r = await rpc("dar_presente", { p_sesion: sesionId });
    setPresenteEnviando(false);
    if (r.ok) { vibrar(30); recargar(); } else setFalla(r.error);
  }

  return (
    <main className="flex flex-1 flex-col gap-3 p-4">
      <div className="flex items-baseline justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold">{nombreSesion(sesion)}</p>
          <p className="text-xs text-texto-2">{ESTADO_SESION[sesion.estado]}</p>
        </div>
        {conexion !== "en_vivo" && <span className="text-xs font-medium text-abstencion">Reconectando…</span>}
      </div>

      {/* Presente */}
      {!presente ? (
        <button
          onClick={darPresente}
          disabled={presenteEnviando || sesion.estado === "levantada"}
          className="presionable rounded-2xl bg-tinta-900 px-5 py-6 text-left text-white shadow-lg shadow-tinta-950/15 disabled:opacity-60"
        >
          <span className="block text-2xl font-semibold tracking-[-0.02em]">{presenteEnviando ? "Registrando…" : "Dar el presente"}</span>
          <span className="mt-1 block text-sm text-tinta-200">
            {asistencia?.motivo ? `Figurás retirado/a: ${asistencia.motivo}` : "Tocá para registrar tu asistencia en el recinto."}
          </span>
        </button>
      ) : (
        <div className="flex items-center justify-between rounded-xl bg-afirmativo-claro px-4 py-2.5 text-sm font-semibold text-afirmativo">
          <span>Presente{asistencia?.actualizado_en ? ` desde las ${horaCorta(asistencia.actualizado_en)}` : ""}</span>
          {soyPresidencia && <span className="rounded-full bg-white/70 px-2 py-0.5 text-xs">Preside</span>}
        </div>
      )}

      {/* Estado de la sesión */}
      {sesion.estado === "cuarto_intermedio" && (
        <Banda tono="alerta" titulo="Cuarto intermedio">
          {der.cuartoAbierto?.motivo || "La sesión está en pausa."} Desde las {der.cuartoAbierto ? horaCorta(der.cuartoAbierto.inicio) : ""}.
        </Banda>
      )}
      {sesion.estado === "convocada" && (
        <Banda tono="info" titulo="La sesión todavía no empezó">
          Podés dar el presente ahora. Presidencia la abre cuando hay quórum ({der.quorum.presentes} de {der.quorum.requerido}).
        </Banda>
      )}
      {sesion.estado === "levantada" && <Banda tono="info" titulo="La sesión finalizó">Gracias. Ya podés cerrar esta pantalla.</Banda>}
      {sesion.estado === "abierta" && !der.quorum.hay && (
        <Banda tono="error" titulo="Sin quórum">
          Hay {der.quorum.presentes} presentes y se requieren {der.quorum.requerido}. La votación queda suspendida.
        </Banda>
      )}

      {/* Votación abierta */}
      {v ? (
        <section className="aparecer tarjeta overflow-hidden">
          <div className="border-b border-linea bg-tinta-950 px-4 py-3 text-white">
            <div className="flex items-center justify-between gap-3">
              <span className="flex items-center gap-2 text-xs font-semibold tracking-wide text-tinta-200 uppercase">
                <span className="punto-vivo size-2 rounded-full bg-negativo" /> Votación {v.numero} abierta
              </span>
              <Cuenta cierraEn={v.cierra_en} ahora={ahora} className="text-lg text-white" />
            </div>
            <h2 className="mt-1 text-lg leading-snug font-semibold">{v.titulo}</h2>
            <p className="mt-0.5 text-xs text-tinta-200">Se requiere {etiquetaRegla(leerRegla(v.regla)).toLowerCase()}</p>
          </div>
          <div className="space-y-2.5 p-4">
            {presidenciaNoVota ? (
              <p className="text-sm text-texto-2">Presidencia solo vota para desempatar, desde la consola de Presidencia.</p>
            ) : !presente ? (
              <p className="text-sm font-medium text-negativo">Tenés que dar el presente para votar.</p>
            ) : (
              <>
                <BotonVoto opcion="afirmativo" elegido={elegido} enviando={enviando} onVotar={votar} deshabilitado={tiempoAgotado || !der.quorum.hay} />
                <BotonVoto opcion="negativo" elegido={elegido} enviando={enviando} onVotar={votar} deshabilitado={tiempoAgotado || !der.quorum.hay} />
                {puedeAbstenerse ? (
                  <BotonVoto opcion="abstencion" elegido={elegido} enviando={enviando} onVotar={votar} deshabilitado={tiempoAgotado || !der.quorum.hay} />
                ) : reglamento.abstencion.modo === "requiere_autorizacion" ? (
                  <p className="pt-1 text-xs text-texto-2">Para abstenerte, el cuerpo tiene que autorizarlo (moción).</p>
                ) : null}
                <p className="pt-1 text-center text-xs text-texto-2" aria-live="polite">
                  {tiempoAgotado
                    ? "Terminó el tiempo para votar."
                    : elegido
                      ? `Tu voto: ${OPCION[elegido]}. Podés cambiarlo hasta el cierre. Es secreto hasta entonces.`
                      : "Elegí una opción. Podés cambiarla hasta el cierre."}
                </p>
              </>
            )}
            {falla && <p role="alert" className="rounded-lg bg-negativo-claro px-3 py-2 text-sm font-medium text-negativo">{falla}</p>}
          </div>
        </section>
      ) : (
        <>
          {falla && <p role="alert" className="rounded-lg bg-negativo-claro px-3 py-2 text-sm font-medium text-negativo">{falla}</p>}
          {der.itemActual && sesion.estado === "abierta" && (
            <section className="tarjeta p-4">
              <p className="text-xs font-semibold tracking-wide text-texto-2 uppercase">En tratamiento</p>
              {der.itemActual.expediente && <p className="mt-1 font-mono text-sm font-semibold">Expte. {der.itemActual.expediente.numero}</p>}
              <p className="mt-0.5 leading-snug">{tituloItem(der.itemActual)}</p>
            </section>
          )}
          {ultima?.resultado && (
            <section className="space-y-2">
              <p className="text-xs font-semibold tracking-wide text-texto-2 uppercase">Última votación · {ultima.titulo}</p>
              <TarjetaResultado resultado={ultima.resultado as unknown as Resultado} />
              {miNominal && (
                <p className="text-sm text-texto-2">
                  Tu voto:{" "}
                  <b className="text-texto">
                    {miNominal.opcion ? OPCION[miNominal.opcion] : "—"}
                    {!miNominal.computado && miNominal.motivo ? ` (no computado: ${MOTIVO[miNominal.motivo].toLowerCase()})` : ""}
                  </b>
                </p>
              )}
            </section>
          )}
          {ultima && !ultima.resultado && (
            <p className="text-sm text-texto-2">Votación {ultima.numero} cerrada. Esperando el resultado…</p>
          )}
          {!der.itemActual && !ultima && sesion.estado === "abierta" && (
            <p className="py-6 text-center text-sm text-texto-2">Cuando Presidencia abra una votación, aparece acá.</p>
          )}
        </>
      )}

      <div className="mt-auto pt-6 text-center">
        <form action={salir}><button className="text-xs text-texto-2 underline underline-offset-4">Salir</button></form>
      </div>
    </main>
  );
}

const VOTO = {
  afirmativo: { base: "bg-white border-afirmativo/30 text-afirmativo", activo: "bg-afirmativo text-white border-afirmativo" },
  negativo: { base: "bg-white border-negativo/30 text-negativo", activo: "bg-negativo text-white border-negativo" },
  abstencion: { base: "bg-white border-abstencion/40 text-[#7a4f0f]", activo: "bg-abstencion text-tinta-950 border-abstencion" },
} as const;

function BotonVoto({
  opcion,
  elegido,
  enviando,
  onVotar,
  deshabilitado,
}: {
  opcion: Opcion;
  elegido: Opcion | null;
  enviando: Opcion | null;
  onVotar: (o: Opcion) => void;
  deshabilitado: boolean;
}) {
  const activo = elegido === opcion;
  const t = VOTO[opcion];
  return (
    <button
      onClick={() => onVotar(opcion)}
      disabled={deshabilitado || enviando !== null}
      aria-pressed={activo}
      className={`presionable flex w-full items-center justify-between rounded-2xl border-2 px-5 py-5 text-left text-xl font-bold tracking-[-0.01em] transition-colors duration-150 disabled:opacity-50 ${activo ? t.activo : t.base}`}
    >
      <span>{OPCION[opcion]}</span>
      <span className="text-sm font-semibold">{enviando === opcion ? "Enviando…" : activo ? "✓ Tu voto" : ""}</span>
    </button>
  );
}

function Banda({ tono, titulo, children }: { tono: "alerta" | "error" | "info"; titulo: string; children: React.ReactNode }) {
  const c = {
    alerta: "bg-abstencion-claro text-[#7a4f0f] border-abstencion/30",
    error: "bg-negativo-claro text-negativo border-negativo/25",
    info: "bg-acento-claro text-tinta-800 border-acento/20",
  }[tono];
  return (
    <div role="status" className={`aparecer rounded-xl border px-4 py-3 ${c}`}>
      <p className="font-semibold">{titulo}</p>
      <p className="mt-0.5 text-sm">{children}</p>
    </div>
  );
}
