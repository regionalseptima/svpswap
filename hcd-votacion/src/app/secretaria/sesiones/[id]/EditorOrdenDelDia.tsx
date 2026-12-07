"use client";

import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCorners,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragOverEvent,
} from "@dnd-kit/core";
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useMemo, useState, useTransition } from "react";
import { Aviso } from "@/components/Aviso";
import { Dialogo } from "@/components/Dialogo";
import { ESTADO_ITEM, TIPO_EXPEDIENTE } from "@/lib/etiquetas";
import { REGLAS, claveRegla, esRegla, etiquetaRegla, reglaDesdeClave, type Reglamento, type TipoExpediente } from "@/lib/reglamento";
import {
  actualizarItem,
  agregarItem,
  agregarSeccion,
  borrarSeccion,
  quitarItem,
  renombrarSeccion,
  reordenarOrdenDelDia,
} from "../../acciones";

interface Seccion { id: string; titulo: string; posicion: number }
interface Item {
  id: string;
  seccion_id: string;
  posicion: number;
  titulo: string;
  estado: string;
  regla: unknown;
  votacion_en_particular: boolean;
  expediente: { id: string; numero: string; caratula: string; tipo: string } | null;
}
interface Expediente { id: string; numero: string; caratula: string; tipo: string }

type Mapa = Record<string, Item[]>;

function agrupar(secciones: Seccion[], items: Item[]): Mapa {
  const m: Mapa = Object.fromEntries(secciones.map((s) => [s.id, [] as Item[]]));
  for (const it of [...items].sort((a, b) => a.posicion - b.posicion)) (m[it.seccion_id] ??= []).push(it);
  return m;
}

export function EditorOrdenDelDia({
  sesionId,
  editable,
  secciones: seccionesIni,
  items,
  expedientes,
  reglamento,
}: {
  sesionId: string;
  editable: boolean;
  secciones: Seccion[];
  items: Item[];
  expedientes: Expediente[];
  reglamento: Reglamento;
}) {
  const [secciones, setSecciones] = useState(seccionesIni);
  const [mapa, setMapa] = useState(() => agrupar(seccionesIni, items));
  const [error, setError] = useState<string | null>(null);
  const [pendiente, iniciar] = useTransition();
  const [agregarEn, setAgregarEn] = useState<string | null>(null);

  // Los datos del servidor mandan cuando cambian (por ejemplo, otro usuario editó).
  const [previo, setPrevio] = useState({ seccionesIni, items });
  if (previo.seccionesIni !== seccionesIni || previo.items !== items) {
    setPrevio({ seccionesIni, items });
    setSecciones(seccionesIni);
    setMapa(agrupar(seccionesIni, items));
  }

  const sensores = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const enExpediente = useMemo(() => new Set(Object.values(mapa).flat().map((i) => i.expediente?.id).filter(Boolean)), [mapa]);

  const correr = (f: () => Promise<{ ok: boolean; error?: string }>) =>
    iniciar(async () => {
      const r = await f();
      setError(r.ok ? null : (r.error ?? "Error"));
    });

  const contenedorDe = (id: string) => (mapa[id] ? id : Object.keys(mapa).find((k) => mapa[k].some((i) => i.id === id)));

  function alArrastrarSobre(e: DragOverEvent) {
    const desde = contenedorDe(String(e.active.id));
    const hacia = e.over ? contenedorDe(String(e.over.id)) : undefined;
    if (!desde || !hacia || desde === hacia) return;
    setMapa((m) => {
      const item = m[desde].find((i) => i.id === e.active.id)!;
      const idx = m[hacia].findIndex((i) => i.id === e.over!.id);
      const destino = [...m[hacia]];
      destino.splice(idx < 0 ? destino.length : idx, 0, { ...item, seccion_id: hacia });
      return { ...m, [desde]: m[desde].filter((i) => i.id !== e.active.id), [hacia]: destino };
    });
  }

  function guardarOrden(m: Mapa, ss: Seccion[]) {
    correr(() =>
      reordenarOrdenDelDia(
        sesionId,
        ss.map((s, i) => ({ id: s.id, posicion: i + 1 })),
        Object.entries(m).flatMap(([sec, lista]) => lista.map((it, i) => ({ id: it.id, seccion_id: sec, posicion: i + 1 }))),
      ),
    );
  }

  function alSoltar(e: DragEndEvent) {
    const cont = contenedorDe(String(e.active.id));
    if (!cont || !e.over) return guardarOrden(mapa, secciones);
    const lista = mapa[cont];
    const a = lista.findIndex((i) => i.id === e.active.id);
    const b = lista.findIndex((i) => i.id === e.over!.id);
    const nuevo = a >= 0 && b >= 0 && a !== b ? { ...mapa, [cont]: arrayMove(lista, a, b) } : mapa;
    setMapa(nuevo);
    guardarOrden(nuevo, secciones);
  }

  function moverSeccion(i: number, d: -1 | 1) {
    const ss = arrayMove(secciones, i, i + d);
    setSecciones(ss);
    guardarOrden(mapa, ss);
  }

  const numeros = new Map(secciones.flatMap((x) => mapa[x.id] ?? []).map((it, k) => [it.id, k + 1]));
  return (
    <div className="mx-auto max-w-4xl">
      {!editable && <div className="mb-4"><Aviso tono="info">La sesión finalizó: el orden del día queda como registro y no se puede modificar.</Aviso></div>}
      {error && <div className="mb-4"><Aviso>{error}</Aviso></div>}
      <DndContext sensors={sensores} collisionDetection={closestCorners} onDragOver={alArrastrarSobre} onDragEnd={alSoltar}>
        <div className="space-y-5">
          {secciones.map((s, si) => (
            <section key={s.id} className="tarjeta">
              <header className="flex items-center gap-2 border-b border-linea px-4 py-3">
                {editable ? (
                  <input
                    defaultValue={s.titulo}
                    aria-label="Título de la sección"
                    onBlur={(e) => e.target.value !== s.titulo && correr(() => renombrarSeccion(sesionId, s.id, e.target.value))}
                    className="min-w-0 flex-1 rounded-md bg-transparent px-1 py-0.5 font-semibold hover:bg-papel focus:bg-white focus:outline-acento"
                  />
                ) : (
                  <h3 className="flex-1 font-semibold">{s.titulo}</h3>
                )}
                {editable && (
                  <div className="flex items-center gap-1 text-texto-2">
                    <button className="presionable rounded-md px-2 py-1 hover:bg-papel-2 disabled:opacity-30" disabled={si === 0 || pendiente} onClick={() => moverSeccion(si, -1)} aria-label="Subir sección">↑</button>
                    <button className="presionable rounded-md px-2 py-1 hover:bg-papel-2 disabled:opacity-30" disabled={si === secciones.length - 1 || pendiente} onClick={() => moverSeccion(si, 1)} aria-label="Bajar sección">↓</button>
                    <button className="presionable rounded-md px-2 py-1 text-xs hover:bg-papel-2" onClick={() => correr(() => borrarSeccion(sesionId, s.id))}>Quitar</button>
                  </div>
                )}
              </header>
              <ZonaSeccion id={s.id}>
                <SortableContext items={(mapa[s.id] ?? []).map((i) => i.id)} strategy={verticalListSortingStrategy}>
                  {(mapa[s.id] ?? []).map((it) => {
                    return (
                      <FilaItem
                        key={it.id}
                        item={it}
                        numero={numeros.get(it.id) ?? 0}
                        editable={editable}
                        reglamento={reglamento}
                        onCambiar={(c) => correr(() => actualizarItem(sesionId, it.id, c))}
                        onQuitar={() => correr(() => quitarItem(sesionId, it.id))}
                      />
                    );
                  })}
                </SortableContext>
                {!(mapa[s.id] ?? []).length && <p className="px-4 py-4 text-sm text-texto-2">Sin asuntos. Arrastrá uno acá o agregalo.</p>}
              </ZonaSeccion>
              {editable && (
                <footer className="border-t border-linea px-4 py-2.5">
                  <button className="text-sm font-semibold text-acento" onClick={() => setAgregarEn(s.id)}>+ Agregar asunto</button>
                </footer>
              )}
            </section>
          ))}
        </div>
      </DndContext>
      {editable && (
        <button
          className="boton-secundario mt-5"
          onClick={() => {
            const t = prompt("Título de la nueva sección", "Proyectos de resolución");
            if (t) correr(() => agregarSeccion(sesionId, t));
          }}
        >
          Agregar sección
        </button>
      )}
      <Dialogo abierto={!!agregarEn} onCerrar={() => setAgregarEn(null)} titulo="Agregar al orden del día" ancho="max-w-2xl">
        {agregarEn && (
          <SelectorAsunto
            expedientes={expedientes}
            yaIncluidos={enExpediente}
            onElegir={(exp, titulo) => {
              correr(() => agregarItem(sesionId, agregarEn, exp, titulo));
              setAgregarEn(null);
            }}
          />
        )}
      </Dialogo>
    </div>
  );
}

function ZonaSeccion({ id, children }: { id: string; children: React.ReactNode }) {
  const { setNodeRef, isOver } = useDroppable({ id });
  return (
    <div ref={setNodeRef} className={`min-h-12 divide-y divide-linea transition-colors ${isOver ? "bg-acento-claro/40" : ""}`}>
      {children}
    </div>
  );
}

function FilaItem({
  item,
  numero,
  editable,
  reglamento,
  onCambiar,
  onQuitar,
}: {
  item: Item;
  numero: number;
  editable: boolean;
  reglamento: Reglamento;
  onCambiar: (c: Parameters<typeof actualizarItem>[2]) => void;
  onQuitar: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: item.id, disabled: !editable });
  const porDefecto = item.expediente ? reglamento.mayoriasPorDefecto.expedientes[item.expediente.tipo as TipoExpediente] : null;
  const regla = esRegla(item.regla) ? item.regla : null;
  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={`flex items-start gap-3 bg-white px-4 py-3 ${isDragging ? "relative z-10 rounded-xl shadow-lg ring-1 ring-linea" : ""}`}
    >
      {editable && (
        <button
          {...attributes}
          {...listeners}
          aria-label="Arrastrar para reordenar"
          className="mt-0.5 cursor-grab touch-none rounded-md px-1 py-1 text-texto-2 hover:bg-papel-2 active:cursor-grabbing"
        >
          <svg viewBox="0 0 12 18" className="h-4 w-3" fill="currentColor"><circle cx="3" cy="3" r="1.5" /><circle cx="9" cy="3" r="1.5" /><circle cx="3" cy="9" r="1.5" /><circle cx="9" cy="9" r="1.5" /><circle cx="3" cy="15" r="1.5" /><circle cx="9" cy="15" r="1.5" /></svg>
        </button>
      )}
      <span className="mt-0.5 w-6 shrink-0 text-right text-sm font-semibold text-texto-2">{numero}.</span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-baseline gap-x-2">
          {item.expediente && <span className="font-mono text-sm font-semibold">{item.expediente.numero}</span>}
          {item.expediente && <span className="text-xs text-texto-2">{TIPO_EXPEDIENTE[item.expediente.tipo]}</span>}
          {item.estado !== "pendiente" && (
            <span className="rounded-full bg-papel-2 px-2 py-0.5 text-[11px] font-semibold text-texto-2">{ESTADO_ITEM[item.estado]}</span>
          )}
        </div>
        <p className="mt-0.5 text-sm leading-snug">{item.titulo || item.expediente?.caratula}</p>
        {editable && (
          <div className="mt-2 flex flex-wrap items-center gap-3 text-xs">
            <select
              aria-label="Mayoría requerida"
              value={regla ? claveRegla(regla) : ""}
              onChange={(e) => onCambiar({ regla: e.target.value ? reglaDesdeClave(e.target.value) : null })}
              className="rounded-lg border border-linea bg-white px-2 py-1"
            >
              <option value="">Mayoría por tipo{porDefecto ? ` (${etiquetaRegla(porDefecto).toLowerCase()})` : ""}</option>
              {REGLAS.map((r) => <option key={claveRegla(r)} value={claveRegla(r)}>{etiquetaRegla(r)}</option>)}
            </select>
            {item.expediente && (
              <label className="flex items-center gap-1.5 text-texto-2">
                <input
                  type="checkbox"
                  checked={item.votacion_en_particular}
                  onChange={(e) => onCambiar({ votacion_en_particular: e.target.checked })}
                  className="accent-tinta-900"
                />
                Votación en general y en particular
              </label>
            )}
          </div>
        )}
      </div>
      {editable && item.estado === "pendiente" && (
        <button onClick={onQuitar} className="presionable rounded-md px-2 py-1 text-xs text-texto-2 hover:bg-papel-2">Quitar</button>
      )}
    </div>
  );
}

function SelectorAsunto({
  expedientes,
  yaIncluidos,
  onElegir,
}: {
  expedientes: Expediente[];
  yaIncluidos: Set<string | undefined>;
  onElegir: (expedienteId: string | null, titulo: string) => void;
}) {
  const [q, setQ] = useState("");
  const [titulo, setTitulo] = useState("");
  const filtro = q.trim().toLowerCase();
  const lista = expedientes.filter((e) => !filtro || e.numero.toLowerCase().includes(filtro) || e.caratula.toLowerCase().includes(filtro)).slice(0, 40);
  return (
    <div className="space-y-4">
      <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar por número o carátula…" className="campo" />
      <ul className="max-h-80 divide-y divide-linea overflow-y-auto rounded-xl border border-linea">
        {lista.map((e) => (
          <li key={e.id}>
            <button
              disabled={yaIncluidos.has(e.id)}
              onClick={() => onElegir(e.id, "")}
              className="flex w-full items-start gap-3 px-3 py-2.5 text-left hover:bg-papel disabled:opacity-40"
            >
              <span className="w-28 shrink-0 font-mono text-sm font-semibold">{e.numero}</span>
              <span className="min-w-0 flex-1 text-sm">
                {e.caratula}
                <span className="block text-xs text-texto-2">{TIPO_EXPEDIENTE[e.tipo]}{yaIncluidos.has(e.id) ? " · ya está en el orden del día" : ""}</span>
              </span>
            </button>
          </li>
        ))}
        {!lista.length && <li className="px-3 py-4 text-sm text-texto-2">No hay expedientes que coincidan.</li>}
      </ul>
      <div className="border-t border-linea pt-4">
        <span className="etiqueta">O un asunto sin expediente</span>
        <div className="flex gap-2">
          <input value={titulo} onChange={(e) => setTitulo(e.target.value)} placeholder="Ej.: Homenaje, Comunicación del Departamento Ejecutivo…" className="campo" />
          <button className="boton-primario" disabled={!titulo.trim()} onClick={() => onElegir(null, titulo)}>Agregar</button>
        </div>
      </div>
    </div>
  );
}
