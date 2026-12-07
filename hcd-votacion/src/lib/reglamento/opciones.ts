import type { ReglaMayoria } from "./tipos";
import { etiquetaRegla } from "./calculo";

/** Reglas de mayoría elegibles en los formularios. */
export const REGLAS: ReglaMayoria[] = [
  { tipo: "simple", base: "presentes" },
  { tipo: "absoluta", base: "presentes" },
  { tipo: "absoluta", base: "total" },
  { tipo: "dos_tercios", base: "presentes" },
  { tipo: "dos_tercios", base: "total" },
  { tipo: "tres_cuartos", base: "presentes" },
  { tipo: "tres_cuartos", base: "total" },
];

export const claveRegla = (r: ReglaMayoria) => (r.tipo === "simple" ? "simple" : `${r.tipo}:${r.base}`);

export function reglaDesdeClave(c: string): ReglaMayoria {
  if (c === "simple") return { tipo: "simple", base: "presentes" };
  const [tipo, base] = c.split(":");
  return { tipo: tipo as ReglaMayoria["tipo"], base: base as ReglaMayoria["base"] };
}

export function esRegla(x: unknown): x is ReglaMayoria {
  const r = x as ReglaMayoria | null;
  return !!r && typeof r === "object" && ["simple", "absoluta", "dos_tercios", "tres_cuartos"].includes(r.tipo);
}

export { etiquetaRegla };
