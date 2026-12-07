"use client";

import { useActionState } from "react";
import { Aviso } from "@/components/Aviso";
import { ingresarConToken, type EstadoIngreso } from "@/app/ingresar/acciones";

export function FormularioToken({ token }: { token: string }) {
  const [estado, accion, enviando] = useActionState(ingresarConToken, { error: null } as EstadoIngreso);
  return (
    <form action={accion} className="space-y-4">
      <input type="hidden" name="token" value={token} />
      {estado.error && <Aviso>{estado.error}</Aviso>}
      <button className="boton-primario w-full py-3.5 text-base" disabled={enviando}>
        {enviando ? "Ingresando…" : "Ingresar como concejal"}
      </button>
    </form>
  );
}
