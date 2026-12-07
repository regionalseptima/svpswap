"use client";

import { useState, useTransition } from "react";
import { Aviso } from "@/components/Aviso";
import { TIPO_EXPEDIENTE, TIPO_MOCION } from "@/lib/etiquetas";
import { REGLAS, claveRegla, etiquetaRegla, reglaDesdeClave, type Reglamento, type TipoExpediente, type TipoMocion } from "@/lib/reglamento";
import { guardarReglamento } from "../acciones";

function Opcion<T extends string>({
  titulo,
  ayuda,
  valor,
  opciones,
  onCambiar,
}: {
  titulo: string;
  ayuda: string;
  valor: T;
  opciones: { valor: T; etiqueta: string; detalle?: string }[];
  onCambiar: (v: T) => void;
}) {
  return (
    <fieldset className="border-b border-linea py-5 last:border-0">
      <legend className="font-semibold">{titulo}</legend>
      <p className="mt-0.5 mb-3 text-sm text-texto-2">{ayuda}</p>
      <div className="grid gap-2 sm:grid-cols-2">
        {opciones.map((o) => (
          <label
            key={o.valor}
            className={`presionable flex cursor-pointer gap-3 rounded-xl border p-3 text-sm ${valor === o.valor ? "border-tinta-900 bg-white ring-1 ring-tinta-900" : "border-linea bg-white/60"}`}
          >
            <input type="radio" checked={valor === o.valor} onChange={() => onCambiar(o.valor)} className="mt-0.5 accent-tinta-900" />
            <span>
              <span className="font-medium">{o.etiqueta}</span>
              {o.detalle && <span className="block text-xs text-texto-2">{o.detalle}</span>}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function EditorReglamento({ inicial }: { inicial: Reglamento }) {
  const [r, setR] = useState(inicial);
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const [pendiente, iniciar] = useTransition();
  const set = (f: (x: Reglamento) => Reglamento) => { setR(f); setMsg(null); };

  return (
    <div className="mx-auto max-w-3xl p-5 md:p-8">
      <section className="tarjeta px-5">
        <Opcion
          titulo="Quórum"
          ayuda="Se calcula sobre el total de miembros del padrón de cada sesión."
          valor={r.quorum.regla}
          opciones={[
            { valor: "mayoria_absoluta", etiqueta: "Mayoría absoluta", detalle: "Más de la mitad: 13 de 24, 13 de 25." },
            { valor: "fraccion", etiqueta: "Otra fracción", detalle: "Por ejemplo, dos tercios del total." },
          ]}
          onCambiar={(v) => set((x) => ({ ...x, quorum: { ...x.quorum, regla: v, numerador: x.quorum.numerador ?? 2, denominador: x.quorum.denominador ?? 3 } }))}
        />
        {r.quorum.regla === "fraccion" && (
          <div className="-mt-2 mb-5 flex items-center gap-2 text-sm">
            <input type="number" min={1} value={r.quorum.numerador ?? 2} onChange={(e) => set((x) => ({ ...x, quorum: { ...x.quorum, numerador: Number(e.target.value) } }))} className="campo w-20" aria-label="Numerador" />
            <span>/</span>
            <input type="number" min={1} value={r.quorum.denominador ?? 3} onChange={(e) => set((x) => ({ ...x, quorum: { ...x.quorum, denominador: Number(e.target.value) } }))} className="campo w-20" aria-label="Denominador" />
            <span className="text-texto-2">del total, redondeado hacia arriba</span>
          </div>
        )}
        <Opcion
          titulo="Presidencia en el quórum"
          ayuda="Si quien preside se cuenta para el quórum y para la base de “presentes” de las mayorías."
          valor={r.presidencia.cuentaParaQuorum ? "si" : "no"}
          opciones={[{ valor: "si", etiqueta: "Cuenta" }, { valor: "no", etiqueta: "No cuenta" }]}
          onCambiar={(v) => set((x) => ({ ...x, presidencia: { ...x.presidencia, cuentaParaQuorum: v === "si" } }))}
        />
        <Opcion
          titulo="Voto de Presidencia"
          ayuda="Cuándo vota quien preside."
          valor={r.presidencia.voto}
          opciones={[
            { valor: "solo_desempate", etiqueta: "Solo en caso de empate", detalle: "Desempata desde la consola de Presidencia." },
            { valor: "siempre", etiqueta: "Vota siempre", detalle: "Vota como cualquier miembro." },
          ]}
          onCambiar={(v) => set((x) => ({ ...x, presidencia: { ...x.presidencia, voto: v } }))}
        />
        {r.presidencia.voto === "siempre" && (
          <Opcion
            titulo="Empate cuando Presidencia vota siempre"
            ayuda="Qué pasa si, con el voto de Presidencia incluido, hay empate."
            valor={r.presidencia.empateConVotoSiempre}
            opciones={[
              { valor: "doble_voto", etiqueta: "Doble voto de Presidencia", detalle: "Su voto define el resultado." },
              { valor: "rechazado", etiqueta: "Se rechaza", detalle: "El empate no alcanza para aprobar." },
            ]}
            onCambiar={(v) => set((x) => ({ ...x, presidencia: { ...x.presidencia, empateConVotoSiempre: v } }))}
          />
        )}
        <Opcion
          titulo="Abstención"
          ayuda="En muchos reglamentos la abstención requiere autorización del cuerpo."
          valor={r.abstencion.modo}
          opciones={[
            { valor: "requiere_autorizacion", etiqueta: "Requiere autorización", detalle: "Por moción aprobada o por Presidencia, para cada asunto." },
            { valor: "libre", etiqueta: "Libre" },
            { valor: "no_permitida", etiqueta: "No se admite", detalle: "Solo afirmativo o negativo." },
          ]}
          onCambiar={(v) => set((x) => ({ ...x, abstencion: { ...x.abstencion, modo: v } }))}
        />
        <Opcion
          titulo="Abstenciones en las mayorías sobre presentes"
          ayuda="Cómo pesan en una mayoría absoluta, de dos tercios o de tres cuartos calculada sobre los presentes."
          valor={r.abstencion.enBasePresentes}
          opciones={[
            { valor: "cuenta_como_presente", etiqueta: "Integran la base", detalle: "En la práctica, suman en contra." },
            { valor: "se_descuenta", etiqueta: "Se descuentan de la base" },
          ]}
          onCambiar={(v) => set((x) => ({ ...x, abstencion: { ...x.abstencion, enBasePresentes: v } }))}
        />
        <Opcion
          titulo="Tablero público mientras se vota"
          ayuda="Qué ven la pantalla del recinto y el portal mientras la votación está abierta."
          valor={r.tableroPublico}
          opciones={[
            { valor: "al_cierre", etiqueta: "Solo quién votó", detalle: "El sentido de cada voto se conoce al cierre." },
            { valor: "en_vivo", etiqueta: "El voto de cada uno, en vivo" },
          ]}
          onCambiar={(v) => set((x) => ({ ...x, tableroPublico: v }))}
        />
        <Opcion
          titulo="Concejal sin conexión al cierre"
          ayuda="Si el celular de alguien dejó de responder cuando se cierra la votación."
          valor={r.votoSinConexion}
          opciones={[
            { valor: "no_cuenta", etiqueta: "Su voto no se computa", detalle: "Figura como “sin conexión”." },
            { valor: "cuenta", etiqueta: "Se computa su último voto" },
          ]}
          onCambiar={(v) => set((x) => ({ ...x, votoSinConexion: v }))}
        />
        <fieldset className="py-5">
          <legend className="font-semibold">Tiempo para considerar “sin conexión”</legend>
          <div className="mt-2 flex items-center gap-2 text-sm">
            <input type="number" min={10} max={300} value={r.segundosSinConexion} onChange={(e) => set((x) => ({ ...x, segundosSinConexion: Number(e.target.value) }))} className="campo w-24" />
            segundos sin señal del celular (cada celular avisa cada 10 segundos)
          </div>
        </fieldset>
      </section>

      <section className="tarjeta mt-6 p-5">
        <h2 className="font-semibold">Mayorías por defecto</h2>
        <p className="mt-0.5 mb-4 text-sm text-texto-2">
          Se proponen al votar y Presidencia puede cambiarlas antes de abrir la votación. Son valores iniciales: verificalos con el
          reglamento interno y la Ley Orgánica aplicable.
        </p>
        <h3 className="titulo-seccion mb-2">Expedientes</h3>
        <div className="mb-5 grid gap-2 sm:grid-cols-2">
          {(Object.keys(TIPO_EXPEDIENTE) as TipoExpediente[]).map((t) => (
            <label key={t} className="flex items-center justify-between gap-3 text-sm">
              <span>{TIPO_EXPEDIENTE[t]}</span>
              <SelectorRegla valor={claveRegla(r.mayoriasPorDefecto.expedientes[t])} onCambiar={(c) => set((x) => ({ ...x, mayoriasPorDefecto: { ...x.mayoriasPorDefecto, expedientes: { ...x.mayoriasPorDefecto.expedientes, [t]: reglaDesdeClave(c) } } }))} />
            </label>
          ))}
        </div>
        <h3 className="titulo-seccion mb-2">Mociones</h3>
        <div className="grid gap-2 sm:grid-cols-2">
          {(Object.keys(TIPO_MOCION) as TipoMocion[]).map((t) => (
            <label key={t} className="flex items-center justify-between gap-3 text-sm">
              <span>{TIPO_MOCION[t]}</span>
              <SelectorRegla valor={claveRegla(r.mayoriasPorDefecto.mociones[t])} onCambiar={(c) => set((x) => ({ ...x, mayoriasPorDefecto: { ...x.mayoriasPorDefecto, mociones: { ...x.mayoriasPorDefecto.mociones, [t]: reglaDesdeClave(c) } } }))} />
            </label>
          ))}
        </div>
      </section>

      <div className="material sticky bottom-0 mt-6 -mx-5 flex items-center justify-end gap-3 border-t border-linea px-5 py-3 md:-mx-8 md:px-8">
        {msg && <span className={`aparecer text-sm font-medium ${msg.ok ? "text-afirmativo" : "text-negativo"}`}>{msg.t}</span>}
        <button
          className="boton-primario"
          disabled={pendiente}
          onClick={() => iniciar(async () => {
            const res = await guardarReglamento(r);
            setMsg(res.ok ? { ok: true, t: "Guardado. Se aplica a las sesiones convocadas." } : { ok: false, t: res.error });
          })}
        >
          {pendiente ? "Guardando…" : "Guardar reglamento"}
        </button>
      </div>
      {!inicial && <Aviso>No se pudo leer el reglamento.</Aviso>}
    </div>
  );
}

function SelectorRegla({ valor, onCambiar }: { valor: string; onCambiar: (c: string) => void }) {
  return (
    <select value={valor} onChange={(e) => onCambiar(e.target.value)} className="rounded-lg border border-linea bg-white px-2 py-1.5 text-sm">
      {REGLAS.map((x) => <option key={claveRegla(x)} value={claveRegla(x)}>{etiquetaRegla(x)}</option>)}
    </select>
  );
}
