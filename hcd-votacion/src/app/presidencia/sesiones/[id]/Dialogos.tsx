"use client";

import { useState } from "react";
import { Aviso } from "@/components/Aviso";
import { Dialogo } from "@/components/Dialogo";
import { Campo } from "@/components/Formulario";
import { TIPO_MOCION } from "@/lib/etiquetas";
import { reglaDeMocion } from "@/lib/envivo/reglas";
import { rpc } from "@/lib/envivo/rpc";
import type { DatosSesion } from "@/lib/envivo/useSesionEnVivo";
import { REGLAS, claveRegla, etiquetaRegla, reglaDesdeClave, type ReglaMayoria } from "@/lib/reglamento";

export interface PedidoVotacion {
  modalidad: "general" | "particular" | "mocion" | "unica";
  titulo: string;
  regla: ReglaMayoria;
  itemId?: string | null;
  mocionId?: string | null;
  articuloId?: string | null;
}

const TIEMPOS = [
  { valor: "", etiqueta: "Sin temporizador" },
  { valor: "30", etiqueta: "30 segundos" },
  { valor: "60", etiqueta: "1 minuto" },
  { valor: "120", etiqueta: "2 minutos" },
  { valor: "300", etiqueta: "5 minutos" },
];

export function SelectorRegla({ valor, onCambio, nombre }: { valor: ReglaMayoria; onCambio: (r: ReglaMayoria) => void; nombre?: string }) {
  return (
    <select name={nombre} className="campo" value={claveRegla(valor)} onChange={(e) => onCambio(reglaDesdeClave(e.target.value))}>
      {REGLAS.map((r) => (
        <option key={claveRegla(r)} value={claveRegla(r)}>{etiquetaRegla(r)}</option>
      ))}
    </select>
  );
}

/** Confirma los datos y abre la votación. */
export function DialogoVotacion({
  sesionId,
  pedido,
  onCerrar,
}: {
  sesionId: string;
  pedido: PedidoVotacion;
  onCerrar: () => void;
}) {
  const [titulo, setTitulo] = useState(pedido.titulo);
  const [regla, setRegla] = useState<ReglaMayoria>(pedido.regla);
  const [segundos, setSegundos] = useState("");
  const [falla, setFalla] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function abrir() {
    setEnviando(true);
    const r = await rpc("abrir_votacion", {
      p_sesion: sesionId,
      p_modalidad: pedido.modalidad,
      p_titulo: titulo,
      p_regla: regla as never,
      p_item: pedido.itemId ?? undefined,
      p_mocion: pedido.mocionId ?? undefined,
      p_articulo: pedido.articuloId ?? undefined,
      p_segundos: segundos ? Number(segundos) : undefined,
    });
    setEnviando(false);
    if (r.ok) onCerrar(); else setFalla(r.error);
  }

  return (
    <Dialogo abierto onCerrar={onCerrar} titulo="Abrir votación">
      <div className="space-y-4">
        <Campo etiqueta="Qué se vota">
          <textarea className="campo min-h-20" value={titulo} onChange={(e) => setTitulo(e.target.value)} />
        </Campo>
        <Campo etiqueta="Mayoría requerida" ayuda="Viene del orden del día o del reglamento. Cambiala solo si el cuerpo lo resolvió.">
          <SelectorRegla valor={regla} onCambio={setRegla} />
        </Campo>
        <Campo etiqueta="Temporizador" ayuda="Al llegar a cero, la votación se cierra sola.">
          <select className="campo" value={segundos} onChange={(e) => setSegundos(e.target.value)}>
            {TIEMPOS.map((t) => <option key={t.valor} value={t.valor}>{t.etiqueta}</option>)}
          </select>
        </Campo>
        {falla && <Aviso>{falla}</Aviso>}
        <div className="flex justify-end gap-2 pt-1">
          <button className="boton-secundario" onClick={onCerrar}>Cancelar</button>
          <button className="boton-primario" disabled={enviando || !titulo.trim()} onClick={abrir}>
            {enviando ? "Abriendo…" : "Abrir votación"}
          </button>
        </div>
      </div>
    </Dialogo>
  );
}

/** Registra una moción planteada en el recinto. */
export function DialogoMocion({
  datos,
  itemId,
  onCerrar,
}: {
  datos: DatosSesion;
  itemId: string | null;
  onCerrar: () => void;
}) {
  const [tipo, setTipo] = useState("de_orden");
  const [regla, setRegla] = useState<ReglaMayoria>(reglaDeMocion(datos.reglamento, "de_orden"));
  const [descripcion, setDescripcion] = useState("");
  const [proponente, setProponente] = useState("");
  const [beneficiario, setBeneficiario] = useState("");
  const [sobreItem, setSobreItem] = useState(!!itemId);
  const [falla, setFalla] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  function cambiarTipo(t: string) {
    setTipo(t);
    setRegla(reglaDeMocion(datos.reglamento, t));
  }

  async function crear() {
    setEnviando(true);
    const r = await rpc("crear_mocion", {
      p_sesion: datos.sesion.id,
      p_tipo: tipo as never,
      p_descripcion: descripcion,
      p_regla: regla as never,
      p_item: sobreItem && itemId ? itemId : undefined,
      p_proponente: proponente || undefined,
      p_beneficiario: beneficiario || undefined,
    });
    setEnviando(false);
    if (r.ok) onCerrar(); else setFalla(r.error);
  }

  const presentes = datos.padron.filter((p) => datos.asistencia.some((a) => a.miembro_id === p.miembro_id && a.presente));
  return (
    <Dialogo abierto onCerrar={onCerrar} titulo="Nueva moción">
      <div className="space-y-4">
        <Campo etiqueta="Tipo">
          <select className="campo" value={tipo} onChange={(e) => cambiarTipo(e.target.value)}>
            {Object.entries(TIPO_MOCION).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </Campo>
        <Campo etiqueta="Mayoría requerida" ayuda="Según el reglamento para este tipo de moción.">
          <SelectorRegla valor={regla} onCambio={setRegla} />
        </Campo>
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo etiqueta="La propone">
            <select className="campo" value={proponente} onChange={(e) => setProponente(e.target.value)}>
              <option value="">—</option>
              {presentes.map((p) => <option key={p.miembro_id} value={p.miembro_id}>{p.apellido}, {p.nombre}</option>)}
            </select>
          </Campo>
          {tipo === "autorizacion_abstencion" && (
            <Campo etiqueta="Pide abstenerse">
              <select className="campo" value={beneficiario} onChange={(e) => setBeneficiario(e.target.value)}>
                <option value="">Elegí…</option>
                {presentes.map((p) => <option key={p.miembro_id} value={p.miembro_id}>{p.apellido}, {p.nombre}</option>)}
              </select>
            </Campo>
          )}
        </div>
        <Campo etiqueta="Descripción">
          <textarea className="campo min-h-16" value={descripcion} onChange={(e) => setDescripcion(e.target.value)} placeholder="Ej.: que se trate sobre tablas el expediente 1402-D-2026" />
        </Campo>
        {itemId && (
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={sobreItem} onChange={(e) => setSobreItem(e.target.checked)} />
            Referida al asunto en tratamiento
          </label>
        )}
        {falla && <Aviso>{falla}</Aviso>}
        <div className="flex justify-end gap-2 pt-1">
          <button className="boton-secundario" onClick={onCerrar}>Cancelar</button>
          <button className="boton-primario" disabled={enviando || (tipo === "autorizacion_abstencion" && !beneficiario)} onClick={crear}>
            {enviando ? "Guardando…" : "Registrar moción"}
          </button>
        </div>
      </div>
    </Dialogo>
  );
}
