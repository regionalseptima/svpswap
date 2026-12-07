"use client";

import { useActionState, useEffect, useRef } from "react";
import type { Resultado } from "@/lib/errores";
import { Aviso } from "./Aviso";

type Accion = (prev: unknown, d: FormData) => Promise<Resultado<unknown>>;

/** Formulario que muestra el error de la acción y se resetea al guardar. */
export function Formulario({
  accion,
  children,
  className = "space-y-3",
  onOk,
  resetear = false,
}: {
  accion: Accion;
  children: (pendiente: boolean) => React.ReactNode;
  className?: string;
  onOk?: () => void;
  resetear?: boolean;
}) {
  const [estado, despachar, pendiente] = useActionState(accion, null);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (estado?.ok) {
      if (resetear) ref.current?.reset();
      onOk?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [estado]);
  return (
    <form ref={ref} action={despachar} className={className}>
      {children(pendiente)}
      {estado && !estado.ok && <Aviso>{estado.error}</Aviso>}
    </form>
  );
}

export function Campo({ etiqueta, children, ayuda }: { etiqueta: string; children: React.ReactNode; ayuda?: string }) {
  return (
    <label className="block">
      <span className="etiqueta">{etiqueta}</span>
      {children}
      {ayuda && <span className="mt-1 block text-xs text-texto-2">{ayuda}</span>}
    </label>
  );
}

export function PuntoColor({ color, className = "size-2.5" }: { color: string | null | undefined; className?: string }) {
  return <span aria-hidden className={`inline-block shrink-0 rounded-full ${className}`} style={{ background: color ?? "#94a3b8" }} />;
}
