"use client";

import QRCode from "qrcode";
import { useEffect, useState, useTransition } from "react";
import { Aviso } from "@/components/Aviso";
import { PuntoColor } from "@/components/Formulario";
import type { CredencialNueva } from "@/lib/auth/credenciales";
import { generarCredenciales } from "../../acciones";

interface FilaPadron { miembro_id: string; nombre: string; apellido: string; bloque_nombre: string | null; bloque_color: string | null }

export function GeneradorCredenciales({
  sesionId,
  sitio,
  padron,
  editable,
}: {
  sesionId: string;
  sitio: string;
  padron: FilaPadron[];
  editable: boolean;
}) {
  const [elegidos, setElegidos] = useState(() => new Set(padron.map((p) => p.miembro_id)));
  const [horas, setHoras] = useState(12);
  const [creds, setCreds] = useState<CredencialNueva[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pendiente, iniciar] = useTransition();
  // Las tarjetas solo se muestran tras generar (en el navegador): window ya existe.
  const base = () => sitio || window.location.origin;

  if (!editable) return <Aviso tono="info">La sesión finalizó: ya no se generan credenciales.</Aviso>;

  if (creds) {
    return (
      <div>
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 print:hidden">
          <Aviso tono="alerta">
            Estos PIN y links se muestran <b>una sola vez</b>. Imprimí la hoja o enviá cada link ahora. Si se pierden, generá credenciales nuevas: las anteriores quedan anuladas.
          </Aviso>
          <div className="flex gap-2">
            <button className="boton-secundario" onClick={() => setCreds(null)}>Volver</button>
            <button className="boton-primario" onClick={() => window.print()}>Imprimir</button>
          </div>
        </div>
        <div className="imprimible grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 print:grid-cols-2 print:gap-3">
          {creds.map((c) => (
            <Tarjeta key={c.miembroId} c={c} p={padron.find((p) => p.miembro_id === c.miembroId)!} base={base()} />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <p className="text-sm text-texto-2">
        Cada concejal recibe un QR con código y un PIN de 6 dígitos, o un link personal. Ambos son de un solo uso: al ingresar, ese
        celular queda como su único dispositivo activo. Si alguien cambia de celular, generale una credencial nueva.
      </p>
      <div className="tarjeta flex flex-wrap items-end gap-4 p-4">
        <label>
          <span className="etiqueta">Vigencia</span>
          <select value={horas} onChange={(e) => setHoras(Number(e.target.value))} className="campo w-40">
            {[2, 4, 8, 12, 24, 48].map((h) => <option key={h} value={h}>{h} horas</option>)}
          </select>
        </label>
        <div className="flex-1 text-sm text-texto-2">{elegidos.size} de {padron.length} seleccionados</div>
        <button
          className="boton-primario"
          disabled={pendiente || !elegidos.size}
          onClick={() =>
            iniciar(async () => {
              const r = await generarCredenciales(sesionId, [...elegidos], horas);
              if (r.ok) { setCreds(r.datos ?? []); setError(null); } else setError(r.error);
            })
          }
        >
          {pendiente ? "Generando…" : "Generar credenciales"}
        </button>
      </div>
      {error && <Aviso>{error}</Aviso>}
      <ul className="tarjeta divide-y divide-linea">
        <li className="flex items-center gap-3 bg-papel/60 px-4 py-2 text-sm">
          <input
            type="checkbox"
            className="size-4 accent-tinta-900"
            checked={elegidos.size === padron.length}
            onChange={(e) => setElegidos(new Set(e.target.checked ? padron.map((p) => p.miembro_id) : []))}
            aria-label="Seleccionar todos"
          />
          <b>Todo el padrón</b>
        </li>
        {padron.map((p) => (
          <li key={p.miembro_id} className="flex items-center gap-3 px-4 py-2 text-sm">
            <input
              type="checkbox"
              className="size-4 accent-tinta-900"
              checked={elegidos.has(p.miembro_id)}
              onChange={() => setElegidos((s) => { const n = new Set(s); if (n.has(p.miembro_id)) n.delete(p.miembro_id); else n.add(p.miembro_id); return n; })}
              aria-label={`${p.apellido}, ${p.nombre}`}
            />
            <PuntoColor color={p.bloque_color} />
            <span className="flex-1">{p.apellido}, {p.nombre}</span>
            <span className="text-xs text-texto-2">{p.bloque_nombre}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Tarjeta({ c, p, base }: { c: CredencialNueva; p: FilaPadron; base: string }) {
  const [qr, setQr] = useState<string | null>(null);
  const [copiado, setCopiado] = useState(false);
  const urlQr = `${base}/ingresar?codigo=${c.codigo}`;
  const link = `${base}/c/${c.token}`;
  useEffect(() => {
    QRCode.toDataURL(urlQr, { margin: 1, width: 280, errorCorrectionLevel: "M", color: { dark: "#111b2e", light: "#ffffff" } }).then(setQr);
  }, [urlQr]);
  return (
    <article className="tarjeta break-inside-avoid p-4">
      <div className="flex items-center gap-2 text-xs text-texto-2">
        <PuntoColor color={p.bloque_color} /> {p.bloque_nombre}
      </div>
      <h3 className="mt-1 text-lg font-semibold leading-tight">{p.apellido}, {p.nombre}</h3>
      <div className="mt-3 flex items-center gap-4">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {qr ? <img src={qr} alt="QR de ingreso" className="size-32 rounded-lg" /> : <div className="size-32 rounded-lg bg-papel-2" />}
        <div className="space-y-2">
          <div>
            <div className="etiqueta mb-0.5">Código</div>
            <div className="font-mono text-base font-semibold tracking-[0.1em]">{c.codigo}</div>
          </div>
          <div>
            <div className="etiqueta mb-0.5">PIN</div>
            <div className="font-mono text-2xl font-bold tracking-[0.25em]">{c.pin}</div>
          </div>
        </div>
      </div>
      <p className="mt-3 text-[11px] leading-snug text-texto-2">
        Un solo uso · vence {new Date(c.expiraEn).toLocaleString("es-AR", { dateStyle: "short", timeStyle: "short" })}
      </p>
      <button
        className="mt-2 text-xs font-semibold text-acento print:hidden"
        onClick={async () => { await navigator.clipboard.writeText(link); setCopiado(true); setTimeout(() => setCopiado(false), 1500); }}
      >
        {copiado ? "Link copiado" : "Copiar link personal"}
      </button>
    </article>
  );
}
