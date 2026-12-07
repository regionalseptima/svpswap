import { esRegla, type ReglaMayoria, type Reglamento, type TipoExpediente, type TipoMocion } from "@/lib/reglamento";

const SIMPLE: ReglaMayoria = { tipo: "simple", base: "presentes" };

/** Mayoría de un asunto: la fijada en el orden del día o, si no, la del reglamento según el tipo de expediente. */
export function reglaDeItem(reglamento: Reglamento, item: { regla: unknown; expediente: { tipo: string } | null } | null): ReglaMayoria {
  if (item && esRegla(item.regla)) return item.regla;
  const tipo = item?.expediente?.tipo as TipoExpediente | undefined;
  return (tipo && reglamento.mayoriasPorDefecto.expedientes[tipo]) || SIMPLE;
}

export function reglaDeMocion(reglamento: Reglamento, tipo: string): ReglaMayoria {
  return reglamento.mayoriasPorDefecto.mociones[tipo as TipoMocion] ?? SIMPLE;
}

export function leerRegla(x: unknown): ReglaMayoria {
  return esRegla(x) ? x : SIMPLE;
}
