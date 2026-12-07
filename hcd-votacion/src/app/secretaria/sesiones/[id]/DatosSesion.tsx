"use client";

import { useTransition } from "react";
import { Campo, Formulario } from "@/components/Formulario";
import { TIPO_SESION } from "@/lib/etiquetas";
import type { Database } from "@/lib/supabase/tipos-db";
import { actualizarSesion, borrarSesion } from "../../acciones";

type Sesion = Database["public"]["Tables"]["sesiones"]["Row"];

export function DatosSesion({ sesion }: { sesion: Sesion }) {
  const editable = sesion.estado === "convocada";
  const [pendiente, iniciar] = useTransition();
  return (
    <div className="mx-auto grid max-w-4xl gap-6 md:grid-cols-2">
      <section className="tarjeta p-5">
        <h2 className="titulo-seccion mb-4">Datos de la convocatoria</h2>
        <Formulario accion={actualizarSesion}>
          {(p) => (
            <fieldset disabled={!editable} className="space-y-3">
              <input type="hidden" name="id" value={sesion.id} />
              <Campo etiqueta="Tipo">
                <select name="tipo" defaultValue={sesion.tipo} className="campo">
                  {Object.entries(TIPO_SESION).map(([v, e]) => <option key={v} value={v}>{e}</option>)}
                </select>
              </Campo>
              <div className="grid grid-cols-3 gap-3">
                <Campo etiqueta="Número"><input name="numero" type="number" defaultValue={sesion.numero} className="campo" /></Campo>
                <Campo etiqueta="Fecha"><input name="fecha" type="date" defaultValue={sesion.fecha} className="campo col-span-2" /></Campo>
                <Campo etiqueta="Hora"><input name="hora" type="time" defaultValue={sesion.hora_convocada?.slice(0, 5) ?? ""} className="campo" /></Campo>
              </div>
              <Campo etiqueta="Título"><input name="titulo" defaultValue={sesion.titulo} className="campo" /></Campo>
              <Campo etiqueta="Visibilidad">
                <select name="publica" defaultValue={sesion.publica ? "1" : "0"} className="campo">
                  <option value="1">Pública</option>
                  <option value="0">Reservada</option>
                </select>
              </Campo>
              {editable ? (
                <div className="flex justify-between pt-1">
                  <button
                    type="button"
                    className="boton-secundario text-negativo"
                    disabled={pendiente}
                    onClick={() => confirm("¿Borrar esta convocatoria? Solo se puede si todavía no tuvo actividad.") && iniciar(async () => { await borrarSesion(sesion.id); })}
                  >
                    Borrar convocatoria
                  </button>
                  <button className="boton-primario" disabled={p}>{p ? "Guardando…" : "Guardar"}</button>
                </div>
              ) : (
                <p className="text-xs text-texto-2">Los datos de la convocatoria se pueden editar solo antes de abrir la sesión.</p>
              )}
            </fieldset>
          )}
        </Formulario>
      </section>
      <section className="tarjeta p-5">
        <h2 className="titulo-seccion mb-4">Acta y exportaciones</h2>
        <p className="mb-4 text-sm text-texto-2">
          El acta se genera a partir del registro inmutable de la sesión: asistencia, ingresos y retiros, cuartos intermedios, mociones y
          votaciones nominales. {sesion.estado !== "levantada" && "Mientras la sesión está en curso es un borrador."}
        </p>
        <div className="flex flex-col gap-2">
          <a href={`/api/acta/${sesion.id}`} target="_blank" className="boton-primario">Descargar acta (PDF)</a>
          <a href={`/api/exportar/${sesion.id}?formato=xlsx`} className="boton-secundario">Votaciones en Excel</a>
          <a href={`/api/exportar/${sesion.id}?formato=csv`} className="boton-secundario">Votaciones en CSV</a>
        </div>
      </section>
    </div>
  );
}
