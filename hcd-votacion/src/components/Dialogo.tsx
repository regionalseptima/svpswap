"use client";

import { useEffect, useRef } from "react";

/** Diálogo modal nativo: foco atrapado, Esc para cerrar, fondo atenuado. */
export function Dialogo({
  abierto,
  onCerrar,
  titulo,
  children,
  ancho = "max-w-lg",
}: {
  abierto: boolean;
  onCerrar: () => void;
  titulo: string;
  children: React.ReactNode;
  ancho?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (abierto && !d.open) d.showModal();
    if (!abierto && d.open) d.close();
  }, [abierto]);
  return (
    <dialog
      ref={ref}
      onClose={onCerrar}
      onClick={(e) => e.target === ref.current && onCerrar()}
      className={`dialogo m-auto w-[calc(100%-2rem)] ${ancho} rounded-2xl border border-linea bg-white p-0 text-texto shadow-2xl backdrop:bg-tinta-950/40`}
    >
      {abierto && (
        <div className="p-5 md:p-6">
          <div className="mb-4 flex items-start justify-between gap-4">
            <h2 className="text-lg font-semibold tracking-[-0.01em]">{titulo}</h2>
            <button onClick={onCerrar} aria-label="Cerrar" className="presionable -m-1 rounded-lg p-1 text-texto-2 hover:bg-papel-2">
              <svg viewBox="0 0 20 20" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M5 5l10 10M15 5L5 15" /></svg>
            </button>
          </div>
          {children}
        </div>
      )}
    </dialog>
  );
}
