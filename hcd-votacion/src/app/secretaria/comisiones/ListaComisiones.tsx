"use client";

import { Formulario } from "@/components/Formulario";
import { guardarComision } from "../acciones";

export function ListaComisiones({ comisiones }: { comisiones: { id: string; nombre: string; sigla: string | null }[] }) {
  return (
    <div className="mx-auto max-w-2xl space-y-4 p-5 md:p-8">
      <ul className="tarjeta divide-y divide-linea">
        {comisiones.map((c) => (
          <li key={c.id} className="px-4 py-2">
            <Formulario accion={guardarComision} className="flex items-center gap-2">
              {(p) => (
                <>
                  <input type="hidden" name="id" value={c.id} />
                  <input name="sigla" defaultValue={c.sigla ?? ""} className="campo w-24 py-1.5 font-mono text-sm" aria-label="Sigla" />
                  <input name="nombre" defaultValue={c.nombre} className="campo flex-1 py-1.5 text-sm" aria-label="Nombre" />
                  <button className="boton-secundario py-1.5 text-xs" disabled={p}>Guardar</button>
                </>
              )}
            </Formulario>
          </li>
        ))}
      </ul>
      <Formulario accion={guardarComision} resetear className="tarjeta flex items-center gap-2 p-4">
        {(p) => (
          <>
            <input name="sigla" placeholder="Sigla" className="campo w-24 font-mono" />
            <input name="nombre" placeholder="Nombre de la comisión" required className="campo flex-1" />
            <button className="boton-primario" disabled={p}>Agregar</button>
          </>
        )}
      </Formulario>
    </div>
  );
}
