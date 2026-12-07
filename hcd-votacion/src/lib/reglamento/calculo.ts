import type {
  ConteoVotos,
  EstadoResultado,
  Opcion,
  Reglamento,
  ReglaMayoria,
  Resultado,
  TipoMayoria,
} from "./tipos";

/* ------------------------------------------------------------------ */
/* Quórum                                                              */
/* ------------------------------------------------------------------ */

export interface EntradaQuorum {
  reglamento: Reglamento;
  /** Miembros del padrón de la sesión (incluida Presidencia). */
  totalCuerpo: number;
  /** Miembros presentes (incluida Presidencia si está presente). */
  presentes: number;
  presidenciaPresente: boolean;
}

export interface Quorum {
  requerido: number;
  /** Presentes que computan para el quórum. */
  presentes: number;
  hay: boolean;
  /** Cuántos faltan para tener quórum (0 si hay). */
  faltan: number;
}

export function quorumRequerido(reglamento: Reglamento, totalCuerpo: number): number {
  if (totalCuerpo <= 0) return 1;
  const q = reglamento.quorum;
  if (q.regla === "fraccion") {
    const num = q.numerador ?? 1;
    const den = q.denominador ?? 2;
    if (num <= 0 || den <= 0) throw new Error("Fracción de quórum inválida");
    return Math.max(1, Math.ceil((totalCuerpo * num) / den));
  }
  return Math.floor(totalCuerpo / 2) + 1;
}

export function presentesEfectivos(
  reglamento: Reglamento,
  presentes: number,
  presidenciaPresente: boolean,
): number {
  const descontar = presidenciaPresente && !reglamento.presidencia.cuentaParaQuorum ? 1 : 0;
  return Math.max(0, presentes - descontar);
}

export function calcularQuorum(e: EntradaQuorum): Quorum {
  const requerido = quorumRequerido(e.reglamento, e.totalCuerpo);
  const presentes = presentesEfectivos(e.reglamento, e.presentes, e.presidenciaPresente);
  return {
    requerido,
    presentes,
    hay: presentes >= requerido,
    faltan: Math.max(0, requerido - presentes),
  };
}

/* ------------------------------------------------------------------ */
/* Abstención                                                          */
/* ------------------------------------------------------------------ */

/** Si un miembro puede elegir "abstención" en una votación. */
export function abstencionPermitida(reglamento: Reglamento, autorizadoPorElCuerpo: boolean): boolean {
  switch (reglamento.abstencion.modo) {
    case "libre":
      return true;
    case "no_permitida":
      return false;
    case "requiere_autorizacion":
      return autorizadoPorElCuerpo;
  }
}

/* ------------------------------------------------------------------ */
/* Mayorías                                                            */
/* ------------------------------------------------------------------ */

/** Votos afirmativos necesarios para una mayoría calificada sobre `base`. */
export function requeridosPara(tipo: Exclude<TipoMayoria, "simple">, base: number): number {
  const b = Math.max(0, base);
  switch (tipo) {
    case "absoluta":
      return Math.floor(b / 2) + 1;
    case "dos_tercios":
      return Math.max(1, Math.ceil((2 * b) / 3));
    case "tres_cuartos":
      return Math.max(1, Math.ceil((3 * b) / 4));
  }
}

const NOMBRE_MAYORIA: Record<TipoMayoria, string> = {
  simple: "Mayoría simple",
  absoluta: "Mayoría absoluta",
  dos_tercios: "Mayoría de dos tercios",
  tres_cuartos: "Mayoría de tres cuartos",
};

export function etiquetaRegla(regla: ReglaMayoria): string {
  if (regla.tipo === "simple") return NOMBRE_MAYORIA.simple;
  return `${NOMBRE_MAYORIA[regla.tipo]} ${regla.base === "presentes" ? "de los presentes" : "del total del cuerpo"}`;
}

export interface EntradaResultado {
  reglamento: Reglamento;
  regla: ReglaMayoria;
  /** Miembros del padrón de la sesión (incluida Presidencia). */
  totalCuerpo: number;
  /** Presentes al cierre (incluida Presidencia si está presente). */
  presentes: number;
  presidenciaPresente: boolean;
  /** Votos computados de los miembros, SIN el voto de Presidencia. */
  votos: ConteoVotos;
  /** Voto ordinario de Presidencia, solo si el reglamento dice que vota siempre. */
  votoPresidencia?: Opcion | null;
  /** Voto de desempate de Presidencia, si ya lo emitió. */
  desempate?: "afirmativo" | "negativo" | null;
}

function plural(n: number, s: string, p: string) {
  return `${n} ${n === 1 ? s : p}`;
}

interface Evaluacion {
  aprobado: boolean;
  requeridos: number;
  base: number;
}

function evaluar(
  e: EntradaResultado,
  conteo: ConteoVotos,
): Evaluacion {
  const { regla, reglamento } = e;
  if (regla.tipo === "simple") {
    return {
      aprobado: conteo.afirmativo > conteo.negativo,
      requeridos: conteo.negativo + 1,
      base: conteo.afirmativo + conteo.negativo,
    };
  }
  let base: number;
  if (regla.base === "total") {
    base = e.totalCuerpo;
  } else {
    base = presentesEfectivos(reglamento, e.presentes, e.presidenciaPresente);
    if (reglamento.abstencion.enBasePresentes === "se_descuenta") base -= conteo.abstencion;
    base = Math.max(0, base);
  }
  const requeridos = requeridosPara(regla.tipo, base);
  return { aprobado: conteo.afirmativo >= requeridos, requeridos, base };
}

function sumar(c: ConteoVotos, o: Opcion, n = 1): ConteoVotos {
  return { ...c, [o]: c[o] + n };
}

/**
 * Calcula el resultado de una votación.
 *
 * Empate = igual cantidad de afirmativos y negativos. Si Presidencia solo vota
 * para desempatar y todavía no lo hizo, el estado es "empate" (pendiente),
 * salvo que el resultado sea el mismo cualquiera sea su voto: en ese caso se
 * resuelve sin pedir el desempate.
 */
export function calcularResultado(e: EntradaResultado): Resultado {
  const { reglamento, regla } = e;
  if (e.votos.afirmativo < 0 || e.votos.negativo < 0 || e.votos.abstencion < 0) {
    throw new Error("Conteo de votos inválido");
  }

  let conteo: ConteoVotos = { ...e.votos };
  const votaSiempre = reglamento.presidencia.voto === "siempre";
  if (votaSiempre && e.votoPresidencia) conteo = sumar(conteo, e.votoPresidencia);

  let definioPresidencia = false;
  let notaEmpate = "";
  let estado: EstadoResultado | null = null;

  if (conteo.afirmativo === conteo.negativo) {
    // ¿Cambia el resultado según hacia dónde se desempate?
    const conAfirmativo = evaluar(e, sumar(conteo, "afirmativo"));
    const conNegativo = evaluar(e, sumar(conteo, "negativo"));
    const decisivo = conAfirmativo.aprobado !== conNegativo.aprobado;

    if (votaSiempre && reglamento.presidencia.empateConVotoSiempre === "rechazado") {
      estado = "rechazado";
      notaEmpate = "Empate: según el reglamento, el asunto se rechaza.";
    } else {
      let sentido: "afirmativo" | "negativo" | null = e.desempate ?? null;
      if (votaSiempre && (e.votoPresidencia === "afirmativo" || e.votoPresidencia === "negativo")) {
        sentido = e.votoPresidencia; // doble voto
      }
      if (sentido) {
        conteo = sumar(conteo, sentido);
        definioPresidencia = decisivo;
        notaEmpate = votaSiempre
          ? `Empate: Presidencia desempató con doble voto ${sentido}.`
          : `Empate: Presidencia desempató por la ${sentido}.`;
      } else if (decisivo) {
        estado = "empate";
      } else {
        notaEmpate = "Empate: el voto de Presidencia no modificaría el resultado.";
      }
    }
  }

  const ev = evaluar(e, conteo);
  if (!estado) estado = ev.aprobado ? "aprobado" : "rechazado";

  const etiqueta = etiquetaRegla(regla);
  const abst = conteo.abstencion > 0 ? `, ${plural(conteo.abstencion, "abstención", "abstenciones")}` : "";
  let baseDescripcion: string;
  let detalle: string;
  if (regla.tipo === "simple") {
    baseDescripcion = "votos afirmativos y negativos emitidos";
    detalle = `${etiqueta}: ${plural(conteo.afirmativo, "voto afirmativo", "votos afirmativos")} contra ${plural(conteo.negativo, "negativo", "negativos")}${abst}.`;
  } else {
    baseDescripcion =
      regla.base === "total"
        ? `total del cuerpo (${ev.base})`
        : `presentes${reglamento.abstencion.enBasePresentes === "se_descuenta" && conteo.abstencion > 0 ? " sin contar abstenciones" : ""} (${ev.base})`;
    detalle = `${etiqueta} (${ev.base}): se requerían ${plural(ev.requeridos, "voto afirmativo", "votos afirmativos")}, se obtuvieron ${conteo.afirmativo}${abst}.`;
  }
  if (notaEmpate) detalle += ` ${notaEmpate}`;
  if (estado === "empate") detalle += " Empate: falta el voto de desempate de Presidencia.";
  else detalle += ` ${estado === "aprobado" ? "APROBADO" : "RECHAZADO"}.`;

  return {
    estado,
    requeridos: ev.requeridos,
    obtenidos: conteo.afirmativo,
    base: ev.base,
    baseDescripcion,
    conteo,
    definioPresidencia,
    detalle,
  };
}
