"use client";

/** Cuenta regresiva hasta `cierraEn`, con la hora del servidor (`ahora`). */
export function Cuenta({ cierraEn, ahora, className = "" }: { cierraEn: string | null; ahora: number; className?: string }) {
  if (!cierraEn) return null;
  const resta = Math.max(0, Math.ceil((new Date(cierraEn).getTime() - ahora) / 1000));
  const m = Math.floor(resta / 60);
  const s = resta % 60;
  const urgente = resta <= 10;
  return (
    <span
      role="timer"
      aria-label={`Quedan ${resta} segundos`}
      className={`tabular-nums font-semibold ${urgente ? "text-negativo" : ""} ${className}`}
    >
      {m}:{String(s).padStart(2, "0")}
    </span>
  );
}

export function segundosRestantes(cierraEn: string | null, ahora: number) {
  if (!cierraEn) return null;
  return Math.max(0, Math.ceil((new Date(cierraEn).getTime() - ahora) / 1000));
}
