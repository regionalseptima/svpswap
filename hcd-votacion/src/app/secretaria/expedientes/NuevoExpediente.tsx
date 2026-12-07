"use client";

import { useState } from "react";
import { Dialogo } from "@/components/Dialogo";
import { Formulario } from "@/components/Formulario";
import { guardarExpediente } from "../acciones";
import { CamposExpediente } from "./FormExpediente";

export function NuevoExpediente({ bloques, comisiones }: { bloques: { id: string; nombre: string }[]; comisiones: { id: string; nombre: string }[] }) {
  const [abierto, setAbierto] = useState(false);
  return (
    <>
      <button className="boton-primario" onClick={() => setAbierto(true)}>Nuevo expediente</button>
      <Dialogo abierto={abierto} onCerrar={() => setAbierto(false)} titulo="Nuevo expediente">
        <Formulario accion={guardarExpediente}>
          {(p) => (
            <>
              <CamposExpediente bloques={bloques} comisiones={comisiones} />
              <div className="flex justify-end pt-1"><button className="boton-primario" disabled={p}>{p ? "Guardando…" : "Crear"}</button></div>
            </>
          )}
        </Formulario>
      </Dialogo>
    </>
  );
}
