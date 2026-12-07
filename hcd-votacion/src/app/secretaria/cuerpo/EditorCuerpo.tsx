"use client";

import { useState, useTransition } from "react";
import { Aviso } from "@/components/Aviso";
import { Dialogo } from "@/components/Dialogo";
import { Campo, Formulario, PuntoColor } from "@/components/Formulario";
import type { Database } from "@/lib/supabase/tipos-db";
import {
  borrarBloque,
  borrarInterbloque,
  cambiarAlta,
  guardarBloque,
  guardarInterbloque,
  guardarMiembro,
} from "../acciones";

type T = Database["public"]["Tables"];
type Bloque = T["bloques"]["Row"];
type Interbloque = T["interbloques"]["Row"];
type Miembro = T["miembros"]["Row"];

type Edicion =
  | { tipo: "miembro"; fila?: Miembro }
  | { tipo: "bloque"; fila?: Bloque }
  | { tipo: "interbloque"; fila?: Interbloque }
  | null;

export function Avatar({ m, tam = "size-10" }: { m: Pick<Miembro, "nombre" | "apellido" | "foto_url">; tam?: string }) {
  if (m.foto_url) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={m.foto_url} alt="" className={`${tam} shrink-0 rounded-full object-cover`} />;
  }
  return (
    <span className={`${tam} grid shrink-0 place-items-center rounded-full bg-papel-2 text-xs font-semibold text-texto-2`}>
      {m.nombre[0]}
      {m.apellido[0]}
    </span>
  );
}

export function EditorCuerpo({
  bloques,
  interbloques,
  miembros,
}: {
  bloques: Bloque[];
  interbloques: Interbloque[];
  miembros: Miembro[];
}) {
  const [edicion, setEdicion] = useState<Edicion>(null);
  const [verBajas, setVerBajas] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pendiente, iniciar] = useTransition();
  const cerrar = () => setEdicion(null);

  const correr = (f: () => Promise<{ ok: boolean; error?: string }>) =>
    iniciar(async () => {
      const r = await f();
      setError(r.ok ? null : (r.error ?? "Error"));
    });

  const visibles = miembros.filter((m) => verBajas || m.activo);
  const grupos = [...bloques.map((b) => ({ bloque: b as Bloque | null })), { bloque: null }]
    .map((g) => ({ ...g, miembros: visibles.filter((m) => m.bloque_id === (g.bloque?.id ?? null)) }))
    .filter((g) => g.bloque || g.miembros.length);

  return (
    <div className="grid gap-6 p-5 md:p-8 lg:grid-cols-[1fr_320px]">
      <section className="min-w-0">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="titulo-seccion">Miembros del cuerpo</h2>
          <div className="flex items-center gap-3">
            <label className="flex items-center gap-2 text-sm text-texto-2">
              <input type="checkbox" checked={verBajas} onChange={(e) => setVerBajas(e.target.checked)} className="accent-tinta-900" />
              Mostrar dados de baja
            </label>
            <button className="boton-primario" onClick={() => setEdicion({ tipo: "miembro" })}>Agregar miembro</button>
          </div>
        </div>
        {error && <div className="mb-3"><Aviso>{error}</Aviso></div>}
        <div className="space-y-4">
          {grupos.map(({ bloque, miembros: ms }) => (
            <div key={bloque?.id ?? "sin"} className="tarjeta overflow-hidden">
              <div className="flex items-center gap-2 border-b border-linea bg-papel/60 px-4 py-2.5">
                <PuntoColor color={bloque?.color} className="size-3" />
                <span className="font-semibold">{bloque?.nombre ?? "Sin bloque"}</span>
                <span className="text-sm text-texto-2">· {ms.filter((m) => m.activo).length}</span>
              </div>
              <ul className="divide-y divide-linea">
                {ms.map((m) => (
                  <li key={m.id} className={`flex items-center gap-3 px-4 py-2.5 ${m.activo ? "" : "opacity-55"}`}>
                    <Avatar m={m} />
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-medium">
                        {m.apellido}, {m.nombre}
                      </div>
                      <div className="text-xs text-texto-2">
                        {m.tipo === "mayor_contribuyente" ? "Mayor contribuyente" : "Concejal"}
                        {!m.activo && " · Dado de baja"}
                      </div>
                    </div>
                    <button className="boton-secundario px-3 py-1.5 text-xs" onClick={() => setEdicion({ tipo: "miembro", fila: m })}>
                      Editar
                    </button>
                    <button
                      className="boton-secundario px-3 py-1.5 text-xs"
                      disabled={pendiente}
                      onClick={() => correr(() => cambiarAlta(m.id, !m.activo))}
                    >
                      {m.activo ? "Dar de baja" : "Reactivar"}
                    </button>
                  </li>
                ))}
                {!ms.length && <li className="px-4 py-3 text-sm text-texto-2">Sin miembros.</li>}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <aside className="space-y-6">
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="titulo-seccion">Bloques</h2>
            <button className="text-sm font-semibold text-acento" onClick={() => setEdicion({ tipo: "bloque" })}>+ Agregar</button>
          </div>
          <ul className="tarjeta divide-y divide-linea">
            {bloques.map((b) => (
              <li key={b.id} className="flex items-center gap-2.5 px-4 py-2.5">
                <PuntoColor color={b.color} className="size-3" />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-medium">{b.nombre}</div>
                  <div className="text-xs text-texto-2">
                    {interbloques.find((i) => i.id === b.interbloque_id)?.nombre ?? "Sin interbloque"}
                  </div>
                </div>
                <button className="text-xs font-semibold text-acento" onClick={() => setEdicion({ tipo: "bloque", fila: b })}>Editar</button>
              </li>
            ))}
          </ul>
        </section>
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="titulo-seccion">Interbloques</h2>
            <button className="text-sm font-semibold text-acento" onClick={() => setEdicion({ tipo: "interbloque" })}>+ Agregar</button>
          </div>
          <ul className="tarjeta divide-y divide-linea">
            {interbloques.map((i) => (
              <li key={i.id} className="flex items-center gap-2.5 px-4 py-2.5">
                <PuntoColor color={i.color} className="size-3" />
                <span className="flex-1 text-sm font-medium">{i.nombre}</span>
                <button className="text-xs font-semibold text-acento" onClick={() => setEdicion({ tipo: "interbloque", fila: i })}>Editar</button>
              </li>
            ))}
            {!interbloques.length && <li className="px-4 py-3 text-sm text-texto-2">No hay interbloques.</li>}
          </ul>
        </section>
      </aside>

      <Dialogo abierto={edicion?.tipo === "miembro"} onCerrar={cerrar} titulo={edicion?.fila ? "Editar miembro" : "Nuevo miembro"}>
        {edicion?.tipo === "miembro" && <FormMiembro fila={edicion.fila} bloques={bloques} onOk={cerrar} />}
      </Dialogo>
      <Dialogo abierto={edicion?.tipo === "bloque"} onCerrar={cerrar} titulo={edicion?.fila ? "Editar bloque" : "Nuevo bloque"} ancho="max-w-md">
        {edicion?.tipo === "bloque" && (
          <Formulario accion={guardarBloque} onOk={cerrar}>
            {(p) => (
              <>
                <input type="hidden" name="id" value={edicion.fila?.id ?? ""} />
                <Campo etiqueta="Nombre"><input name="nombre" defaultValue={edicion.fila?.nombre} required className="campo" /></Campo>
                <div className="grid grid-cols-[1fr_auto_90px] gap-3">
                  <Campo etiqueta="Sigla"><input name="sigla" defaultValue={edicion.fila?.sigla ?? ""} className="campo" /></Campo>
                  <Campo etiqueta="Color"><input type="color" name="color" defaultValue={edicion.fila?.color ?? "#2563eb"} className="h-11 w-14 cursor-pointer rounded-xl border border-linea bg-white p-1" /></Campo>
                  <Campo etiqueta="Orden"><input type="number" name="orden" defaultValue={edicion.fila?.orden ?? bloques.length + 1} className="campo" /></Campo>
                </div>
                <Campo etiqueta="Interbloque">
                  <select name="interbloque_id" defaultValue={edicion.fila?.interbloque_id ?? ""} className="campo">
                    <option value="">Ninguno</option>
                    {interbloques.map((i) => <option key={i.id} value={i.id}>{i.nombre}</option>)}
                  </select>
                </Campo>
                <div className="flex justify-between gap-2 pt-2">
                  {edicion.fila ? (
                    <button type="button" className="boton-secundario text-negativo" onClick={() => { correr(() => borrarBloque(edicion.fila!.id)); cerrar(); }}>Borrar</button>
                  ) : <span />}
                  <button className="boton-primario" disabled={p}>{p ? "Guardando…" : "Guardar"}</button>
                </div>
              </>
            )}
          </Formulario>
        )}
      </Dialogo>
      <Dialogo abierto={edicion?.tipo === "interbloque"} onCerrar={cerrar} titulo={edicion?.fila ? "Editar interbloque" : "Nuevo interbloque"} ancho="max-w-md">
        {edicion?.tipo === "interbloque" && (
          <Formulario accion={guardarInterbloque} onOk={cerrar}>
            {(p) => (
              <>
                <input type="hidden" name="id" value={edicion.fila?.id ?? ""} />
                <div className="grid grid-cols-[1fr_auto] gap-3">
                  <Campo etiqueta="Nombre"><input name="nombre" defaultValue={edicion.fila?.nombre} required className="campo" /></Campo>
                  <Campo etiqueta="Color"><input type="color" name="color" defaultValue={edicion.fila?.color ?? "#64748b"} className="h-11 w-14 cursor-pointer rounded-xl border border-linea bg-white p-1" /></Campo>
                </div>
                <div className="flex justify-between gap-2 pt-2">
                  {edicion.fila ? (
                    <button type="button" className="boton-secundario text-negativo" onClick={() => { correr(() => borrarInterbloque(edicion.fila!.id)); cerrar(); }}>Borrar</button>
                  ) : <span />}
                  <button className="boton-primario" disabled={p}>{p ? "Guardando…" : "Guardar"}</button>
                </div>
              </>
            )}
          </Formulario>
        )}
      </Dialogo>
    </div>
  );
}

function FormMiembro({ fila, bloques, onOk }: { fila?: Miembro; bloques: Bloque[]; onOk: () => void }) {
  const [vista, setVista] = useState<string | null>(fila?.foto_url ?? null);
  const [quitar, setQuitar] = useState(false);
  return (
    <Formulario accion={guardarMiembro} onOk={onOk}>
      {(p) => (
        <>
          <input type="hidden" name="id" value={fila?.id ?? ""} />
          <input type="hidden" name="quitar_foto" value={quitar ? "1" : ""} />
          <div className="flex items-center gap-4">
            {vista ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={vista} alt="" className="size-16 rounded-full object-cover" />
            ) : (
              <span className="grid size-16 place-items-center rounded-full bg-papel-2 text-xs text-texto-2">Sin foto</span>
            )}
            <div className="space-y-1 text-sm">
              <label className="boton-secundario cursor-pointer">
                Elegir foto
                <input
                  type="file"
                  name="foto"
                  accept="image/jpeg,image/png,image/webp"
                  className="sr-only"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) { setVista(URL.createObjectURL(f)); setQuitar(false); }
                  }}
                />
              </label>
              {vista && (
                <button type="button" className="block text-xs text-texto-2 underline" onClick={() => { setVista(null); setQuitar(true); }}>
                  Quitar foto
                </button>
              )}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Campo etiqueta="Nombre"><input name="nombre" defaultValue={fila?.nombre} required className="campo" /></Campo>
            <Campo etiqueta="Apellido"><input name="apellido" defaultValue={fila?.apellido} required className="campo" /></Campo>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Campo etiqueta="Bloque">
              <select name="bloque_id" defaultValue={fila?.bloque_id ?? ""} className="campo">
                <option value="">Sin bloque</option>
                {bloques.map((b) => <option key={b.id} value={b.id}>{b.nombre}</option>)}
              </select>
            </Campo>
            <Campo etiqueta="Carácter">
              <select name="tipo" defaultValue={fila?.tipo ?? "concejal"} className="campo">
                <option value="concejal">Concejal</option>
                <option value="mayor_contribuyente">Mayor contribuyente</option>
              </select>
            </Campo>
          </div>
          <div className="flex justify-end pt-2">
            <button className="boton-primario" disabled={p}>{p ? "Guardando…" : "Guardar"}</button>
          </div>
        </>
      )}
    </Formulario>
  );
}
