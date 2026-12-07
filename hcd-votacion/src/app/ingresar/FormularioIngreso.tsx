"use client";

import { useActionState, useState } from "react";
import { Aviso } from "@/components/Aviso";
import { ingresarConPin, ingresarPersonal, type EstadoIngreso } from "./acciones";

const inicial: EstadoIngreso = { error: null };

export function FormularioIngreso({ codigoInicial }: { codigoInicial?: string }) {
  const [modo, setModo] = useState<"concejal" | "personal">("concejal");
  const [estadoPin, accionPin, enviandoPin] = useActionState(ingresarConPin, inicial);
  const [estadoPersonal, accionPersonal, enviandoPersonal] = useActionState(ingresarPersonal, inicial);

  return (
    <div className="w-full">
      <div role="tablist" aria-label="Tipo de ingreso" className="relative mb-6 grid grid-cols-2 rounded-xl bg-papel-2 p-1 text-sm font-semibold">
        <span
          aria-hidden
          className="absolute inset-y-1 left-1 w-[calc(50%-4px)] rounded-lg bg-white shadow-sm transition-transform duration-200 ease-[var(--ease-out)]"
          style={{ transform: modo === "personal" ? "translateX(100%)" : "none" }}
        />
        {(["concejal", "personal"] as const).map((m) => (
          <button
            key={m}
            role="tab"
            aria-selected={modo === m}
            onClick={() => setModo(m)}
            className={`relative z-10 rounded-lg py-2 transition-colors ${modo === m ? "text-texto" : "text-texto-2"}`}
          >
            {m === "concejal" ? "Concejal" : "Personal del Concejo"}
          </button>
        ))}
      </div>

      {modo === "concejal" ? (
        <form action={accionPin} className="aparecer space-y-4" key="concejal">
          <div>
            <label htmlFor="codigo" className="etiqueta">Código de la credencial</label>
            <input
              id="codigo"
              name="codigo"
              defaultValue={codigoInicial}
              autoCapitalize="characters"
              autoComplete="off"
              spellCheck={false}
              required
              className="campo font-mono tracking-[0.12em] uppercase"
              placeholder="Ej.: K7M2Q9XA"
            />
          </div>
          <div>
            <label htmlFor="pin" className="etiqueta">PIN</label>
            <input
              id="pin"
              name="pin"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="\d{6}"
              maxLength={6}
              required
              autoFocus={!!codigoInicial}
              className="campo text-center font-mono text-2xl tracking-[0.5em]"
              placeholder="••••••"
            />
            <p className="mt-1.5 text-xs text-texto-2">Seis dígitos, de un solo uso. Te lo entrega Secretaría junto con el QR.</p>
          </div>
          {estadoPin.error && <Aviso>{estadoPin.error}</Aviso>}
          <button className="boton-primario w-full py-3 text-base" disabled={enviandoPin}>
            {enviandoPin ? "Verificando…" : "Ingresar"}
          </button>
        </form>
      ) : (
        <form action={accionPersonal} className="aparecer space-y-4" key="personal">
          <div>
            <label htmlFor="email" className="etiqueta">Email</label>
            <input id="email" name="email" type="email" autoComplete="username" required className="campo" />
          </div>
          <div>
            <label htmlFor="clave" className="etiqueta">Contraseña</label>
            <input id="clave" name="clave" type="password" autoComplete="current-password" required className="campo" />
          </div>
          {estadoPersonal.error && <Aviso>{estadoPersonal.error}</Aviso>}
          <button className="boton-primario w-full py-3 text-base" disabled={enviandoPersonal}>
            {enviandoPersonal ? "Ingresando…" : "Ingresar"}
          </button>
        </form>
      )}
    </div>
  );
}
