"use client";

import { useState, useTransition } from "react";
import { Aviso } from "@/components/Aviso";
import { Campo, Formulario } from "@/components/Formulario";
import { TIPO_DESPACHO, fecha } from "@/lib/etiquetas";
import type { Database } from "@/lib/supabase/tipos-db";
import { borrarArticulo, borrarDespacho, guardarArticulo, guardarDespacho, guardarExpediente } from "../../acciones";
import { CamposExpediente } from "../FormExpediente";

type T = Database["public"]["Tables"];

export function EdicionExpediente({
  expediente,
  despachos,
  articulos,
  bloques,
  comisiones,
}: {
  expediente: T["expedientes"]["Row"];
  despachos: (T["despachos"]["Row"] & { comision: { nombre: string } | null })[];
  articulos: T["articulos"]["Row"][];
  bloques: { id: string; nombre: string }[];
  comisiones: { id: string; nombre: string }[];
}) {
  const [error, setError] = useState<string | null>(null);
  const [guardado, setGuardado] = useState(false);
  const [, iniciar] = useTransition();
  const correr = (f: () => Promise<{ ok: boolean; error?: string }>) =>
    iniciar(async () => { const r = await f(); setError(r.ok ? null : (r.error ?? "Error")); });
  const siguiente = (articulos.at(-1)?.numero ?? 0) + 1;

  return (
    <div className="grid gap-6 p-5 md:p-8 xl:grid-cols-2">
      <section className="tarjeta p-5">
        <h2 className="titulo-seccion mb-4">Datos</h2>
        <Formulario accion={guardarExpediente} onOk={() => { setGuardado(true); setTimeout(() => setGuardado(false), 2000); }}>
          {(p) => (
            <>
              <CamposExpediente v={expediente} bloques={bloques} comisiones={comisiones} />
              <div className="flex items-center justify-end gap-3 pt-1">
                {guardado && <span className="aparecer text-sm font-medium text-afirmativo">Guardado</span>}
                <button className="boton-primario" disabled={p}>{p ? "Guardando…" : "Guardar"}</button>
              </div>
            </>
          )}
        </Formulario>
      </section>

      <div className="space-y-6">
        {error && <Aviso>{error}</Aviso>}
        <section className="tarjeta p-5">
          <h2 className="titulo-seccion mb-3">Despachos de comisión</h2>
          <ul className="mb-4 divide-y divide-linea">
            {despachos.map((d) => (
              <li key={d.id} className="py-3">
                <div className="flex items-center gap-2 text-sm">
                  <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${d.tipo === "minoria" ? "bg-abstencion-claro text-[#7a4f0f]" : "bg-acento-claro text-tinta-800"}`}>
                    {TIPO_DESPACHO[d.tipo]}
                  </span>
                  <span className="font-medium">{d.comision?.nombre ?? "Comisión"}</span>
                  <span className="text-texto-2">· {fecha(d.fecha)}</span>
                  <button className="ml-auto text-xs text-texto-2 hover:text-negativo" onClick={() => correr(() => borrarDespacho(d.id, expediente.id))}>Quitar</button>
                </div>
                {d.texto && <p className="mt-1 text-sm text-texto-2">{d.texto}</p>}
              </li>
            ))}
            {!despachos.length && <li className="py-2 text-sm text-texto-2">Sin despachos.</li>}
          </ul>
          <Formulario accion={guardarDespacho} resetear className="space-y-3 rounded-xl bg-papel p-3">
            {(p) => (
              <>
                <input type="hidden" name="expediente_id" value={expediente.id} />
                <div className="grid grid-cols-[1fr_140px_150px] gap-2">
                  <select name="comision_id" className="campo" defaultValue={expediente.comision_id ?? ""} aria-label="Comisión">
                    {comisiones.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
                  </select>
                  <select name="tipo" className="campo" aria-label="Tipo de despacho">
                    {Object.entries(TIPO_DESPACHO).map(([k, e]) => <option key={k} value={k}>{e}</option>)}
                  </select>
                  <input name="fecha" type="date" className="campo" aria-label="Fecha" />
                </div>
                <textarea name="texto" rows={2} className="campo" placeholder="Texto del despacho (ej.: aconseja la aprobación…)" />
                <div className="flex justify-end"><button className="boton-secundario" disabled={p}>Agregar despacho</button></div>
              </>
            )}
          </Formulario>
        </section>

        <section className="tarjeta p-5">
          <h2 className="titulo-seccion mb-1">Articulado</h2>
          <p className="mb-3 text-xs text-texto-2">Para la votación en particular, artículo por artículo.</p>
          <ol className="mb-4 divide-y divide-linea">
            {articulos.map((a) => (
              <li key={a.id} className="flex gap-3 py-2.5 text-sm">
                <b className="w-14 shrink-0">Art. {a.numero}°</b>
                <p className="flex-1">{a.texto}</p>
                <button className="self-start text-xs text-texto-2 hover:text-negativo" onClick={() => correr(() => borrarArticulo(a.id, expediente.id))}>Quitar</button>
              </li>
            ))}
            {!articulos.length && <li className="py-2 text-sm text-texto-2">Sin articulado cargado.</li>}
          </ol>
          <Formulario accion={guardarArticulo} resetear className="space-y-2 rounded-xl bg-papel p-3">
            {(p) => (
              <>
                <input type="hidden" name="expediente_id" value={expediente.id} />
                <div className="grid grid-cols-[90px_1fr] gap-2">
                  <Campo etiqueta="Artículo"><input name="numero" type="number" min={1} defaultValue={siguiente} key={siguiente} className="campo" /></Campo>
                  <Campo etiqueta="Texto"><textarea name="texto" rows={2} required className="campo" /></Campo>
                </div>
                <div className="flex justify-end"><button className="boton-secundario" disabled={p}>Agregar artículo</button></div>
              </>
            )}
          </Formulario>
        </section>
      </div>
    </div>
  );
}
