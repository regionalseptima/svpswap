"use client";

import { Campo } from "@/components/Formulario";
import { TIPO_EXPEDIENTE } from "@/lib/etiquetas";

export interface ValoresExpediente {
  id?: string;
  numero?: string;
  caratula?: string;
  autor?: string;
  bloque_id?: string | null;
  tipo?: string;
  comision_id?: string | null;
  fecha_ingreso?: string;
}

export function CamposExpediente({
  v = {},
  bloques,
  comisiones,
}: {
  v?: ValoresExpediente;
  bloques: { id: string; nombre: string }[];
  comisiones: { id: string; nombre: string }[];
}) {
  return (
    <>
      <input type="hidden" name="id" value={v.id ?? ""} />
      <div className="grid grid-cols-2 gap-3">
        <Campo etiqueta="Número" ayuda="Formato: 1234-D-2026">
          <input name="numero" defaultValue={v.numero} required className="campo font-mono uppercase" placeholder="1234-D-2026" />
        </Campo>
        <Campo etiqueta="Tipo">
          <select name="tipo" defaultValue={v.tipo ?? "ordenanza"} className="campo">
            {Object.entries(TIPO_EXPEDIENTE).map(([k, e]) => <option key={k} value={k}>{e}</option>)}
          </select>
        </Campo>
      </div>
      <Campo etiqueta="Carátula"><textarea name="caratula" defaultValue={v.caratula} required rows={3} className="campo" /></Campo>
      <div className="grid grid-cols-2 gap-3">
        <Campo etiqueta="Autor"><input name="autor" defaultValue={v.autor} className="campo" placeholder="Conc. … / Departamento Ejecutivo" /></Campo>
        <Campo etiqueta="Bloque del autor">
          <select name="bloque_id" defaultValue={v.bloque_id ?? ""} className="campo">
            <option value="">—</option>
            {bloques.map((b) => <option key={b.id} value={b.id}>{b.nombre}</option>)}
          </select>
        </Campo>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Campo etiqueta="Comisión de origen">
          <select name="comision_id" defaultValue={v.comision_id ?? ""} className="campo">
            <option value="">—</option>
            {comisiones.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
          </select>
        </Campo>
        <Campo etiqueta="Fecha de ingreso"><input name="fecha_ingreso" type="date" defaultValue={v.fecha_ingreso} className="campo" /></Campo>
      </div>
    </>
  );
}
