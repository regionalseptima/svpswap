"use client";

import { useState } from "react";
import { Dialogo } from "@/components/Dialogo";
import { Campo, Formulario } from "@/components/Formulario";
import { TIPO_SESION } from "@/lib/etiquetas";
import { crearSesion } from "../acciones";

export function NuevaSesion({ numeroSugerido }: { numeroSugerido: number }) {
  const [abierto, setAbierto] = useState(false);
  const hoy = new Date().toLocaleDateString("en-CA", { timeZone: "America/Argentina/Buenos_Aires" });
  return (
    <>
      <button className="boton-primario" onClick={() => setAbierto(true)}>Convocar sesión</button>
      <Dialogo abierto={abierto} onCerrar={() => setAbierto(false)} titulo="Convocar sesión">
        <Formulario accion={crearSesion}>
          {(p) => (
            <>
              <Campo etiqueta="Tipo">
                <select name="tipo" className="campo" defaultValue="ordinaria">
                  {Object.entries(TIPO_SESION).map(([v, e]) => <option key={v} value={v}>{e}</option>)}
                </select>
              </Campo>
              <div className="grid grid-cols-3 gap-3">
                <Campo etiqueta="Número"><input name="numero" type="number" min={1} defaultValue={numeroSugerido} required className="campo" /></Campo>
                <Campo etiqueta="Período"><input name="periodo" type="number" defaultValue={new Date().getFullYear()} required className="campo" /></Campo>
                <Campo etiqueta="Hora"><input name="hora" type="time" defaultValue="10:00" className="campo" /></Campo>
              </div>
              <Campo etiqueta="Fecha"><input name="fecha" type="date" defaultValue={hoy} required className="campo" /></Campo>
              <Campo etiqueta="Título (opcional)"><input name="titulo" className="campo" placeholder="Ej.: Décimo novena Sesión Ordinaria" /></Campo>
              <Campo etiqueta="Visibilidad" ayuda="Las sesiones públicas se ven en el portal y en la pantalla del recinto.">
                <select name="publica" className="campo" defaultValue="1">
                  <option value="1">Pública</option>
                  <option value="0">Reservada</option>
                </select>
              </Campo>
              <p className="text-xs text-texto-2">
                Se crea con las secciones habituales del orden del día y con todos los miembros activos en el padrón. Ambas cosas se pueden cambiar.
              </p>
              <div className="flex justify-end pt-1">
                <button className="boton-primario" disabled={p}>{p ? "Creando…" : "Convocar"}</button>
              </div>
            </>
          )}
        </Formulario>
      </Dialogo>
    </>
  );
}
