import type { Reglamento, ReglaMayoria } from "./tipos";

const simple: ReglaMayoria = { tipo: "simple", base: "presentes" };

/**
 * Valores iniciales. NO pretenden reproducir el reglamento interno de ningún
 * Concejo en particular: son un punto de partida que Secretaría debe revisar
 * y ajustar en "Configuración del cuerpo" antes de la primera sesión.
 */
export const REGLAMENTO_POR_DEFECTO: Reglamento = {
  quorum: { regla: "mayoria_absoluta" },
  presidencia: {
    cuentaParaQuorum: true,
    voto: "solo_desempate",
    empateConVotoSiempre: "doble_voto",
  },
  abstencion: { modo: "requiere_autorizacion", enBasePresentes: "cuenta_como_presente" },
  tableroPublico: "al_cierre",
  votoSinConexion: "no_cuenta",
  segundosSinConexion: 25,
  mayoriasPorDefecto: {
    expedientes: {
      ordenanza: simple,
      decreto: simple,
      resolucion: simple,
      comunicacion: simple,
    },
    mociones: {
      de_orden: simple,
      de_preferencia: simple,
      sobre_tablas: { tipo: "dos_tercios", base: "presentes" },
      vuelta_a_comision: simple,
      apartamiento_reglamento: { tipo: "tres_cuartos", base: "presentes" },
      autorizacion_abstencion: simple,
      reconsideracion: { tipo: "dos_tercios", base: "presentes" },
      otra: simple,
    },
  },
};

/** Combina un reglamento parcial (guardado en la base) con los valores por defecto. */
export function normalizarReglamento(parcial: unknown): Reglamento {
  const p = (parcial ?? {}) as Partial<Reglamento>;
  const d = REGLAMENTO_POR_DEFECTO;
  return {
    quorum: { ...d.quorum, ...p.quorum },
    presidencia: { ...d.presidencia, ...p.presidencia },
    abstencion: { ...d.abstencion, ...p.abstencion },
    tableroPublico: p.tableroPublico ?? d.tableroPublico,
    votoSinConexion: p.votoSinConexion ?? d.votoSinConexion,
    segundosSinConexion: p.segundosSinConexion ?? d.segundosSinConexion,
    mayoriasPorDefecto: {
      expedientes: { ...d.mayoriasPorDefecto.expedientes, ...p.mayoriasPorDefecto?.expedientes },
      mociones: { ...d.mayoriasPorDefecto.mociones, ...p.mayoriasPorDefecto?.mociones },
    },
  };
}
