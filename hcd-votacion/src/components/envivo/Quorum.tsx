import type { Quorum } from "@/lib/reglamento";

/** Indicador de quórum: barra con la marca del mínimo requerido. */
export function IndicadorQuorum({ quorum, total, oscuro = false, grande = false }: { quorum: Quorum; total: number; oscuro?: boolean; grande?: boolean }) {
  const pct = (n: number) => `${Math.min(100, (n / Math.max(1, total)) * 100)}%`;
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <span className={`font-semibold ${grande ? "text-lg" : "text-sm"}`}>
          {quorum.hay ? "Hay quórum" : "Sin quórum"}
        </span>
        <span className={`tabular-nums ${grande ? "text-lg" : "text-sm"} ${oscuro ? "text-tinta-200" : "text-texto-2"}`}>
          <b className={oscuro ? "text-white" : "text-texto"}>{quorum.presentes}</b> presentes · mínimo {quorum.requerido} de {total}
        </span>
      </div>
      <div className={`relative mt-2 h-2.5 overflow-hidden rounded-full ${oscuro ? "bg-white/10" : "bg-papel-2"}`}>
        <div
          className="h-full rounded-full transition-[width,background-color] duration-500 ease-[var(--ease-out)]"
          style={{ width: pct(quorum.presentes), background: quorum.hay ? "var(--color-afirmativo)" : "var(--color-negativo)" }}
        />
        <div className={`absolute inset-y-0 w-0.5 ${oscuro ? "bg-white" : "bg-tinta-900"}`} style={{ left: pct(quorum.requerido) }} title="Mínimo para el quórum" />
      </div>
      {!quorum.hay && (
        <p className={`mt-1.5 text-xs font-medium ${oscuro ? "text-red-300" : "text-negativo"}`}>
          {quorum.faltan === 1 ? "Falta 1 miembro" : `Faltan ${quorum.faltan} miembros`} para el quórum. La votación queda bloqueada.
        </p>
      )}
    </div>
  );
}

export function PuntoConexion({ conectado, titulo }: { conectado: boolean; titulo?: string }) {
  return (
    <span
      title={titulo ?? (conectado ? "Conectado" : "Sin conexión")}
      aria-label={conectado ? "Conectado" : "Sin conexión"}
      className={`inline-block size-2 shrink-0 rounded-full ${conectado ? "bg-afirmativo" : "bg-sin-voto/50 ring-1 ring-sin-voto"}`}
    />
  );
}
