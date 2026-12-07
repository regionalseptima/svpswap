import { describe, expect, it } from "vitest";
import {
  abstencionPermitida,
  calcularQuorum,
  calcularResultado,
  requeridosPara,
  type EntradaResultado,
  type Reglamento,
} from ".";
import { REGLAMENTO_POR_DEFECTO, normalizarReglamento } from "./defecto";
import { esNumeroExpedienteValido, normalizarNumeroExpediente } from "./expediente";

const R = REGLAMENTO_POR_DEFECTO;
const con = (cambios: Partial<Reglamento> & Record<string, unknown>): Reglamento =>
  normalizarReglamento({ ...R, ...cambios });

const base = (over: Partial<EntradaResultado>): EntradaResultado => ({
  reglamento: R,
  regla: { tipo: "simple", base: "presentes" },
  totalCuerpo: 24,
  presentes: 24,
  presidenciaPresente: true,
  votos: { afirmativo: 0, negativo: 0, abstencion: 0 },
  ...over,
});

describe("quórum", () => {
  it("mayoría absoluta de 24 es 13", () => {
    const q = calcularQuorum({ reglamento: R, totalCuerpo: 24, presentes: 13, presidenciaPresente: true });
    expect(q).toEqual({ requerido: 13, presentes: 13, hay: true, faltan: 0 });
  });

  it("quórum justo menos uno: no hay quórum", () => {
    const q = calcularQuorum({ reglamento: R, totalCuerpo: 24, presentes: 12, presidenciaPresente: true });
    expect(q.hay).toBe(false);
    expect(q.faltan).toBe(1);
  });

  it("cuerpo impar: 25 miembros requieren 13", () => {
    expect(calcularQuorum({ reglamento: R, totalCuerpo: 25, presentes: 13, presidenciaPresente: false }).hay).toBe(true);
    expect(calcularQuorum({ reglamento: R, totalCuerpo: 25, presentes: 12, presidenciaPresente: false }).hay).toBe(false);
  });

  it("si Presidencia no cuenta para el quórum, se descuenta", () => {
    const r = con({ presidencia: { ...R.presidencia, cuentaParaQuorum: false } });
    const q = calcularQuorum({ reglamento: r, totalCuerpo: 24, presentes: 13, presidenciaPresente: true });
    expect(q.presentes).toBe(12);
    expect(q.hay).toBe(false);
    // Si Presidencia no está presente no hay nada que descontar.
    expect(calcularQuorum({ reglamento: r, totalCuerpo: 24, presentes: 13, presidenciaPresente: false }).hay).toBe(true);
  });

  it("quórum por fracción configurable (dos tercios de 24 = 16)", () => {
    const r = con({ quorum: { regla: "fraccion", numerador: 2, denominador: 3 } });
    expect(calcularQuorum({ reglamento: r, totalCuerpo: 24, presentes: 16, presidenciaPresente: true }).hay).toBe(true);
    expect(calcularQuorum({ reglamento: r, totalCuerpo: 24, presentes: 15, presidenciaPresente: true }).hay).toBe(false);
  });

  it("Asamblea con mayores contribuyentes: 48 miembros requieren 25", () => {
    expect(calcularQuorum({ reglamento: R, totalCuerpo: 48, presentes: 25, presidenciaPresente: true }).requerido).toBe(25);
  });
});

describe("requeridos para mayorías calificadas", () => {
  it.each([
    ["absoluta", 24, 13],
    ["absoluta", 23, 12],
    ["absoluta", 1, 1],
    ["dos_tercios", 24, 16],
    ["dos_tercios", 22, 15],
    ["dos_tercios", 23, 16],
    ["dos_tercios", 3, 2],
    ["tres_cuartos", 24, 18],
    ["tres_cuartos", 22, 17],
    ["tres_cuartos", 13, 10],
  ] as const)("%s de %i → %i", (tipo, b, esperado) => {
    expect(requeridosPara(tipo, b)).toBe(esperado);
  });

  it("nunca requiere cero votos", () => {
    expect(requeridosPara("dos_tercios", 0)).toBe(1);
    expect(requeridosPara("tres_cuartos", 0)).toBe(1);
  });
});

describe("mayoría simple", () => {
  it("aprueba con más afirmativos que negativos", () => {
    const r = calcularResultado(base({ votos: { afirmativo: 12, negativo: 11, abstencion: 0 } }));
    expect(r.estado).toBe("aprobado");
    expect(r.detalle).toContain("12 votos afirmativos contra 11 negativos");
  });

  it("las abstenciones no cuentan en la simple", () => {
    const r = calcularResultado(base({ votos: { afirmativo: 3, negativo: 2, abstencion: 18 } }));
    expect(r.estado).toBe("aprobado");
    expect(r.detalle).toContain("18 abstenciones");
  });

  it("empate con desempate pendiente", () => {
    const r = calcularResultado(base({ votos: { afirmativo: 11, negativo: 11, abstencion: 1 } }));
    expect(r.estado).toBe("empate");
    expect(r.detalle).toContain("falta el voto de desempate");
  });

  it("empate desempatado por la afirmativa", () => {
    const r = calcularResultado(
      base({ votos: { afirmativo: 11, negativo: 11, abstencion: 1 }, desempate: "afirmativo" }),
    );
    expect(r.estado).toBe("aprobado");
    expect(r.obtenidos).toBe(12);
    expect(r.definioPresidencia).toBe(true);
  });

  it("empate desempatado por la negativa", () => {
    const r = calcularResultado(
      base({ votos: { afirmativo: 11, negativo: 11, abstencion: 1 }, desempate: "negativo" }),
    );
    expect(r.estado).toBe("rechazado");
    expect(r.definioPresidencia).toBe(true);
  });

  it("todos se abstienen: es empate 0 a 0", () => {
    const r = calcularResultado(base({ votos: { afirmativo: 0, negativo: 0, abstencion: 23 } }));
    expect(r.estado).toBe("empate");
  });

  it("nadie vota: empate 0 a 0", () => {
    expect(calcularResultado(base({})).estado).toBe("empate");
  });

  it("si no hay empate se ignora un desempate cargado por error", () => {
    const r = calcularResultado(
      base({ votos: { afirmativo: 13, negativo: 10, abstencion: 0 }, desempate: "negativo" }),
    );
    expect(r.estado).toBe("aprobado");
    expect(r.obtenidos).toBe(13);
  });
});

describe("Presidencia vota siempre", () => {
  const siempre = (empate: "doble_voto" | "rechazado") =>
    con({ presidencia: { cuentaParaQuorum: true, voto: "siempre", empateConVotoSiempre: empate } });

  it("su voto se suma como uno más", () => {
    const r = calcularResultado(
      base({
        reglamento: siempre("doble_voto"),
        votos: { afirmativo: 11, negativo: 12, abstencion: 0 },
        votoPresidencia: "afirmativo",
      }),
    );
    // 12 a 12 → doble voto afirmativo → 13 a 12
    expect(r.estado).toBe("aprobado");
    expect(r.obtenidos).toBe(13);
    expect(r.detalle).toContain("doble voto");
  });

  it("empate con regla 'rechazado'", () => {
    const r = calcularResultado(
      base({
        reglamento: siempre("rechazado"),
        votos: { afirmativo: 11, negativo: 12, abstencion: 0 },
        votoPresidencia: "afirmativo",
      }),
    );
    expect(r.estado).toBe("rechazado");
    expect(r.detalle).toContain("se rechaza");
  });

  it("si Presidencia se abstuvo y hay empate, queda pendiente de desempate", () => {
    const r = calcularResultado(
      base({
        reglamento: con({
          presidencia: { cuentaParaQuorum: true, voto: "siempre", empateConVotoSiempre: "doble_voto" },
          abstencion: { modo: "libre", enBasePresentes: "cuenta_como_presente" },
        }),
        votos: { afirmativo: 11, negativo: 11, abstencion: 1 },
        votoPresidencia: "abstencion",
      }),
    );
    expect(r.estado).toBe("empate");
  });

  it("con 'solo_desempate' se ignora un voto ordinario de Presidencia", () => {
    const r = calcularResultado(
      base({ votos: { afirmativo: 12, negativo: 11, abstencion: 0 }, votoPresidencia: "negativo" }),
    );
    expect(r.estado).toBe("aprobado");
    expect(r.conteo.negativo).toBe(11);
  });
});

describe("mayorías calificadas", () => {
  it("dos tercios de presentes (22): 15 requeridos, 18 obtenidos", () => {
    const r = calcularResultado(
      base({
        regla: { tipo: "dos_tercios", base: "presentes" },
        presentes: 22,
        votos: { afirmativo: 18, negativo: 3, abstencion: 0 },
      }),
    );
    expect(r.estado).toBe("aprobado");
    expect(r.requeridos).toBe(15);
    expect(r.detalle).toBe(
      "Mayoría de dos tercios de los presentes (22): se requerían 15 votos afirmativos, se obtuvieron 18. APROBADO.",
    );
  });

  it("dos tercios justos y uno menos", () => {
    const regla = { tipo: "dos_tercios", base: "presentes" } as const;
    expect(
      calcularResultado(base({ regla, presentes: 24, votos: { afirmativo: 16, negativo: 7, abstencion: 0 } })).estado,
    ).toBe("aprobado");
    expect(
      calcularResultado(base({ regla, presentes: 24, votos: { afirmativo: 15, negativo: 8, abstencion: 0 } })).estado,
    ).toBe("rechazado");
  });

  it("absoluta del total: los ausentes juegan en contra", () => {
    const r = calcularResultado(
      base({
        regla: { tipo: "absoluta", base: "total" },
        presentes: 14,
        votos: { afirmativo: 12, negativo: 1, abstencion: 0 },
      }),
    );
    expect(r.requeridos).toBe(13);
    expect(r.estado).toBe("rechazado");
    expect(r.baseDescripcion).toBe("total del cuerpo (24)");
  });

  it("tres cuartos del total para apartamiento del reglamento", () => {
    const regla = { tipo: "tres_cuartos", base: "total" } as const;
    expect(
      calcularResultado(base({ regla, votos: { afirmativo: 18, negativo: 5, abstencion: 0 } })).estado,
    ).toBe("aprobado");
    expect(
      calcularResultado(base({ regla, votos: { afirmativo: 17, negativo: 6, abstencion: 0 } })).estado,
    ).toBe("rechazado");
  });

  it("abstenciones que cuentan como presentes suben la exigencia", () => {
    const reglamento = con({ abstencion: { modo: "libre", enBasePresentes: "cuenta_como_presente" } });
    const r = calcularResultado(
      base({
        reglamento,
        regla: { tipo: "absoluta", base: "presentes" },
        presentes: 20,
        votos: { afirmativo: 10, negativo: 4, abstencion: 5 },
      }),
    );
    expect(r.base).toBe(20);
    expect(r.requeridos).toBe(11);
    expect(r.estado).toBe("rechazado");
  });

  it("abstenciones que se descuentan de la base", () => {
    const reglamento = con({ abstencion: { modo: "libre", enBasePresentes: "se_descuenta" } });
    const r = calcularResultado(
      base({
        reglamento,
        regla: { tipo: "absoluta", base: "presentes" },
        presentes: 20,
        votos: { afirmativo: 10, negativo: 4, abstencion: 5 },
      }),
    );
    expect(r.base).toBe(15);
    expect(r.requeridos).toBe(8);
    expect(r.estado).toBe("aprobado");
    expect(r.baseDescripcion).toContain("sin contar abstenciones");
  });

  it("empate en absoluta de presentes: el desempate es decisivo", () => {
    const regla = { tipo: "absoluta", base: "presentes" } as const;
    const pendiente = calcularResultado(base({ regla, votos: { afirmativo: 12, negativo: 12, abstencion: 0 } }));
    expect(pendiente.estado).toBe("empate");
    const resuelto = calcularResultado(
      base({ regla, votos: { afirmativo: 12, negativo: 12, abstencion: 0 }, desempate: "afirmativo" }),
    );
    expect(resuelto.estado).toBe("aprobado");
    expect(resuelto.obtenidos).toBe(13);
  });

  it("empate en dos tercios: el desempate no alcanza y se rechaza sin pedirlo", () => {
    const r = calcularResultado(
      base({
        regla: { tipo: "dos_tercios", base: "presentes" },
        presentes: 20,
        votos: { afirmativo: 9, negativo: 9, abstencion: 1 },
      }),
    );
    expect(r.estado).toBe("rechazado");
    expect(r.detalle).toContain("no modificaría el resultado");
  });

  it("Presidencia que no cuenta para el quórum tampoco integra la base de presentes", () => {
    const reglamento = con({ presidencia: { ...R.presidencia, cuentaParaQuorum: false } });
    const r = calcularResultado(
      base({
        reglamento,
        regla: { tipo: "absoluta", base: "presentes" },
        presentes: 21,
        votos: { afirmativo: 11, negativo: 9, abstencion: 0 },
      }),
    );
    expect(r.base).toBe(20);
    expect(r.requeridos).toBe(11);
    expect(r.estado).toBe("aprobado");
  });

  it("rechaza conteos negativos", () => {
    expect(() => calcularResultado(base({ votos: { afirmativo: -1, negativo: 0, abstencion: 0 } }))).toThrow();
  });
});

describe("abstención", () => {
  it("según el modo del reglamento", () => {
    const m = (modo: Reglamento["abstencion"]["modo"]) =>
      con({ abstencion: { modo, enBasePresentes: "cuenta_como_presente" } });
    expect(abstencionPermitida(m("libre"), false)).toBe(true);
    expect(abstencionPermitida(m("no_permitida"), true)).toBe(false);
    expect(abstencionPermitida(m("requiere_autorizacion"), false)).toBe(false);
    expect(abstencionPermitida(m("requiere_autorizacion"), true)).toBe(true);
  });
});

describe("número de expediente", () => {
  it.each(["1234-D-2026", "1-I-2026", "12345-AM-2026", "567-DE-2025"])("%s es válido", (n) => {
    expect(esNumeroExpedienteValido(n)).toBe(true);
  });
  it.each(["1234D2026", "1234-d", "123456-D-2026", "1234-D-26", ""])("%s es inválido", (n) => {
    expect(esNumeroExpedienteValido(n)).toBe(false);
  });
  it("normaliza espacios, minúsculas y guiones largos", () => {
    expect(normalizarNumeroExpediente(" 1234 – d – 2026 ")).toBe("1234-D-2026");
  });
});
