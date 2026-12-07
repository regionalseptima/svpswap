export const TIPO_SESION: Record<string, string> = {
  ordinaria: "Ordinaria",
  extraordinaria: "Extraordinaria",
  especial: "Especial",
  asamblea_mayores_contribuyentes: "Asamblea de Concejales y Mayores Contribuyentes",
};

export const ESTADO_SESION: Record<string, string> = {
  convocada: "Convocada",
  abierta: "En curso",
  cuarto_intermedio: "Cuarto intermedio",
  levantada: "Finalizada",
};

export const TIPO_EXPEDIENTE: Record<string, string> = {
  ordenanza: "Ordenanza",
  decreto: "Decreto",
  resolucion: "Resolución",
  comunicacion: "Comunicación",
};

export const TIPO_DESPACHO: Record<string, string> = {
  mayoria: "Mayoría",
  minoria: "Minoría",
  unanime: "Unánime",
};

export const TIPO_MOCION: Record<string, string> = {
  de_orden: "Moción de orden",
  de_preferencia: "Moción de preferencia",
  sobre_tablas: "Tratamiento sobre tablas",
  vuelta_a_comision: "Vuelta a comisión",
  apartamiento_reglamento: "Apartamiento del reglamento",
  autorizacion_abstencion: "Autorización para abstenerse",
  reconsideracion: "Reconsideración",
  otra: "Otra moción",
};

export const ESTADO_ITEM: Record<string, string> = {
  pendiente: "Pendiente",
  en_tratamiento: "En tratamiento",
  aprobado: "Aprobado",
  rechazado: "Rechazado",
  aprobado_en_general: "Aprobado en general",
  vuelta_a_comision: "Vuelta a comisión",
  con_preferencia: "Con preferencia",
  retirado: "Retirado",
  tratado: "Tratado",
};

export const OPCION: Record<string, string> = {
  afirmativo: "Afirmativo",
  negativo: "Negativo",
  abstencion: "Abstención",
};

export const MOTIVO: Record<string, string> = {
  ausente: "Ausente",
  no_voto: "No votó",
  sin_conexion: "Sin conexión",
  presidencia: "Preside",
};

export function nombreSesion(s: { numero: number; tipo: string; periodo: number }) {
  return `Sesión ${TIPO_SESION[s.tipo]?.toLowerCase() ?? s.tipo} N.º ${s.numero}/${s.periodo}`;
}

const fmtFecha = new Intl.DateTimeFormat("es-AR", { day: "numeric", month: "long", year: "numeric", timeZone: "America/Argentina/Buenos_Aires" });
const fmtHora = new Intl.DateTimeFormat("es-AR", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false, timeZone: "America/Argentina/Buenos_Aires" });
const fmtHoraCorta = new Intl.DateTimeFormat("es-AR", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "America/Argentina/Buenos_Aires" });

export const fecha = (d: string | Date) => fmtFecha.format(typeof d === "string" ? new Date(d.length === 10 ? d + "T12:00:00" : d) : d);
export const hora = (d: string | Date) => fmtHora.format(new Date(d));
export const horaCorta = (d: string | Date) => fmtHoraCorta.format(new Date(d));
