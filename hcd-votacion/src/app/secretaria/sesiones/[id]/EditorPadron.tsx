"use client";

import { useState, useTransition } from "react";
import { Aviso } from "@/components/Aviso";
import { PuntoColor } from "@/components/Formulario";
import { armarPadron } from "../../acciones";

interface Miembro { id: string; nombre: string; apellido: string; bloque_id: string | null; tipo: string }
interface Bloque { id: string; nombre: string; color: string }
interface FilaPadron { miembro_id: string; es_presidencia: boolean }

export function EditorPadron({
  sesionId,
  editable,
  padron,
  miembros,
  bloques,
}: {
  sesionId: string;
  editable: boolean;
  padron: (FilaPadron & { nombre: string; apellido: string; bloque_nombre: string | null; bloque_color: string | null })[];
  miembros: Miembro[];
  bloques: Bloque[];
}) {
  const [elegidos, setElegidos] = useState(() => new Set(padron.map((p) => p.miembro_id)));
  const [presidencia, setPresidencia] = useState<string | null>(padron.find((p) => p.es_presidencia)?.miembro_id ?? null);
  const [msg, setMsg] = useState<{ ok: boolean; texto: string } | null>(null);
  const [pendiente, iniciar] = useTransition();

  if (!editable) {
    return (
      <div className="mx-auto max-w-3xl space-y-4">
        <Aviso tono="info">El padrón queda fijo al abrir la sesión. Tiene {padron.length} miembros.</Aviso>
        <ul className="tarjeta divide-y divide-linea">
          {padron.map((p) => (
            <li key={p.miembro_id} className="flex items-center gap-3 px-4 py-2.5 text-sm">
              <PuntoColor color={p.bloque_color} />
              <span className="flex-1">{p.apellido}, {p.nombre}</span>
              <span className="text-texto-2">{p.bloque_nombre}</span>
              {p.es_presidencia && <span className="rounded bg-tinta-900 px-1.5 py-0.5 text-[10px] font-bold text-white uppercase">Preside</span>}
            </li>
          ))}
        </ul>
      </div>
    );
  }

  const alternar = (id: string) =>
    setElegidos((s) => {
      const n = new Set(s);
      if (n.has(id)) { n.delete(id); if (presidencia === id) setPresidencia(null); } else n.add(id);
      return n;
    });

  const grupos = [...bloques, { id: null as unknown as string, nombre: "Sin bloque", color: "#8a93a6" }]
    .map((b) => ({ b, ms: miembros.filter((m) => m.bloque_id === (b.id ?? null)) }))
    .filter((g) => g.ms.length);

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <p className="text-sm text-texto-2">
        Elegí quiénes integran el cuerpo en esta sesión y quién preside. Para una Asamblea con Mayores Contribuyentes, cargalos primero en
        “Concejales y bloques” con el carácter correspondiente. El total del padrón es la base del quórum.
      </p>
      <div className="tarjeta sticky top-20 z-10 flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="text-sm">
          <b>{elegidos.size}</b> miembros · quórum: <b>{Math.floor(elegidos.size / 2) + 1}</b> (mayoría absoluta)
          {!presidencia && <span className="ml-2 text-negativo">· Falta indicar quién preside</span>}
        </div>
        <button
          className="boton-primario"
          disabled={pendiente || !elegidos.size}
          onClick={() =>
            iniciar(async () => {
              const r = await armarPadron(sesionId, [...elegidos], presidencia);
              setMsg(r.ok ? { ok: true, texto: "Padrón guardado." } : { ok: false, texto: r.error });
            })
          }
        >
          {pendiente ? "Guardando…" : "Guardar padrón"}
        </button>
      </div>
      {msg && <Aviso tono={msg.ok ? "ok" : "error"}>{msg.texto}</Aviso>}
      {grupos.map(({ b, ms }) => (
        <div key={b.id ?? "sin"} className="tarjeta overflow-hidden">
          <div className="flex items-center gap-2 border-b border-linea bg-papel/60 px-4 py-2">
            <PuntoColor color={b.color} className="size-3" />
            <span className="text-sm font-semibold">{b.nombre}</span>
          </div>
          <ul className="divide-y divide-linea">
            {ms.map((m) => (
              <li key={m.id} className="flex items-center gap-3 px-4 py-2.5 text-sm">
                <input type="checkbox" checked={elegidos.has(m.id)} onChange={() => alternar(m.id)} className="size-4 accent-tinta-900" aria-label={`Incluir a ${m.apellido}`} />
                <span className="flex-1">
                  {m.apellido}, {m.nombre}
                  {m.tipo === "mayor_contribuyente" && <span className="ml-2 text-xs text-texto-2">Mayor contribuyente</span>}
                </span>
                <label className={`flex items-center gap-1.5 text-xs ${elegidos.has(m.id) ? "text-texto-2" : "invisible"}`}>
                  <input type="radio" name="presidencia" checked={presidencia === m.id} onChange={() => setPresidencia(m.id)} className="accent-tinta-900" />
                  Preside
                </label>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
