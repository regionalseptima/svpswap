import type { Resultado } from "@/lib/reglamento";

const TONO = {
  aprobado: { claro: "bg-afirmativo-claro text-afirmativo border-afirmativo/25", oscuro: "bg-afirmativo text-white", texto: "Aprobado" },
  rechazado: { claro: "bg-negativo-claro text-negativo border-negativo/25", oscuro: "bg-negativo text-white", texto: "Rechazado" },
  empate: { claro: "bg-abstencion-claro text-[#7a4f0f] border-abstencion/30", oscuro: "bg-abstencion text-tinta-950", texto: "Empate" },
} as const;

/** Resultado de una votación: veredicto, conteo y el detalle de la mayoría. */
export function TarjetaResultado({ resultado, oscuro = false, grande = false }: { resultado: Resultado; oscuro?: boolean; grande?: boolean }) {
  const t = TONO[resultado.estado];
  const c = resultado.conteo;
  return (
    <div className={`aparecer overflow-hidden rounded-2xl ${oscuro ? "" : "border"} ${oscuro ? t.oscuro : t.claro}`}>
      <div className={`flex flex-wrap items-center justify-between gap-x-6 gap-y-2 ${grande ? "px-8 py-6" : "px-4 py-3"}`}>
        <span className={`font-bold tracking-[-0.02em] uppercase ${grande ? "text-6xl" : "text-xl"}`}>{t.texto}</span>
        <span className={`flex gap-4 tabular-nums font-semibold ${grande ? "text-3xl" : "text-sm"}`}>
          <span>Afirmativos {c.afirmativo}</span>
          <span>Negativos {c.negativo}</span>
          {c.abstencion > 0 && <span>Abstenciones {c.abstencion}</span>}
        </span>
      </div>
      <p className={`${grande ? "px-8 pb-6 text-2xl" : "px-4 pb-3 text-sm"} font-medium opacity-90`}>
        {resultado.detalle}
        {resultado.definioPresidencia && " Definió el voto de Presidencia."}
      </p>
    </div>
  );
}
