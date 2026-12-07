import ExcelJS from "exceljs";
import { datosActa, type DatosActa } from "@/lib/actas/datos";
import { ESTADO_ITEM, MOTIVO, OPCION, hora } from "@/lib/etiquetas";

export const dynamic = "force-dynamic";

/** Una fila por voto nominal: la tabla más útil para analizar. */
function filasNominales(d: DatosActa) {
  return d.votaciones
    .filter((v) => v.estado === "cerrada")
    .flatMap((v) =>
      v.nominal.map((n) => ({
        votacion: v.numero,
        titulo: v.titulo,
        mayoria: v.reglaTexto,
        resultado: v.res?.estado ?? "",
        concejal: `${n.apellido}, ${n.nombre}`,
        bloque: n.bloque_nombre ?? "",
        voto: n.opcion ? OPCION[n.opcion] : "",
        computado: n.computado ? "Sí" : "No",
        motivo: n.motivo ? MOTIVO[n.motivo] : "",
      })),
    );
}

function csv(filas: Record<string, string | number>[]) {
  if (filas.length === 0) return "";
  const cols = Object.keys(filas[0]);
  const esc = (x: unknown) => {
    const t = String(x ?? "");
    return /[",;\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
  };
  return [cols.join(","), ...filas.map((f) => cols.map((c) => esc(f[c])).join(","))].join("\r\n");
}

export async function GET(req: Request, ctx: RouteContext<"/api/exportar/[id]">) {
  const { id } = await ctx.params;
  const formato = new URL(req.url).searchParams.get("formato") === "csv" ? "csv" : "xlsx";
  const d = await datosActa(id);
  if (!d) return new Response("Sesión no encontrada", { status: 404 });
  const base = `sesion-${d.sesion.tipo}-${d.sesion.numero}-${d.sesion.periodo}`;

  if (formato === "csv") {
    // BOM para que Excel abra bien los acentos.
    return new Response("﻿" + csv(filasNominales(d)), {
      headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${base}-votos.csv"` },
    });
  }

  const wb = new ExcelJS.Workbook();
  wb.creator = d.cuerpo?.nombre ?? "Concejo Deliberante";
  const hoja = (nombre: string, columnas: { header: string; key: string; width: number }[], filas: object[]) => {
    const h = wb.addWorksheet(nombre);
    h.columns = columnas;
    h.addRows(filas);
    h.getRow(1).font = { bold: true };
    h.views = [{ state: "frozen", ySplit: 1 }];
    h.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: columnas.length } };
  };
  hoja("Votaciones", [
    { header: "N.º", key: "numero", width: 6 },
    { header: "Título", key: "titulo", width: 60 },
    { header: "Estado", key: "estado", width: 10 },
    { header: "Mayoría", key: "mayoria", width: 34 },
    { header: "Resultado", key: "resultado", width: 12 },
    { header: "Afirmativos", key: "af", width: 12 },
    { header: "Negativos", key: "ne", width: 11 },
    { header: "Abstenciones", key: "ab", width: 13 },
    { header: "Detalle", key: "detalle", width: 80 },
    { header: "Cerrada", key: "cerrada", width: 10 },
  ], d.votaciones.map((v) => ({
    numero: v.numero, titulo: v.titulo, estado: v.estado, mayoria: v.reglaTexto, resultado: v.res?.estado ?? "",
    af: v.res?.conteo.afirmativo ?? "", ne: v.res?.conteo.negativo ?? "", ab: v.res?.conteo.abstencion ?? "",
    detalle: v.res?.detalle ?? "", cerrada: v.cerrada_en ? hora(v.cerrada_en) : "",
  })));
  hoja("Votos nominales", [
    { header: "Votación", key: "votacion", width: 9 },
    { header: "Título", key: "titulo", width: 50 },
    { header: "Mayoría", key: "mayoria", width: 30 },
    { header: "Resultado", key: "resultado", width: 11 },
    { header: "Concejal", key: "concejal", width: 28 },
    { header: "Bloque", key: "bloque", width: 24 },
    { header: "Voto", key: "voto", width: 12 },
    { header: "Computado", key: "computado", width: 11 },
    { header: "Motivo", key: "motivo", width: 14 },
  ], filasNominales(d));
  hoja("Asistencia", [
    { header: "Concejal", key: "concejal", width: 28 },
    { header: "Bloque", key: "bloque", width: 24 },
    { header: "Presente al cierre", key: "presente", width: 18 },
    { header: "Preside", key: "preside", width: 9 },
  ], d.padron.map((p) => ({
    concejal: `${p.apellido}, ${p.nombre}`, bloque: p.bloque_nombre ?? "",
    presente: d.presente.get(p.miembro_id)?.presente ? "Sí" : "No", preside: p.es_presidencia ? "Sí" : "",
  })));
  hoja("Orden del día", [
    { header: "Expediente", key: "exp", width: 14 },
    { header: "Asunto", key: "asunto", width: 70 },
    { header: "Estado", key: "estado", width: 20 },
  ], d.items.map((i) => ({ exp: i.expediente?.numero ?? "", asunto: i.titulo || i.expediente?.caratula, estado: ESTADO_ITEM[i.estado] })));
  hoja("Registro de eventos", [
    { header: "Id", key: "id", width: 8 },
    { header: "Hora", key: "hora", width: 10 },
    { header: "Tipo", key: "tipo", width: 18 },
    { header: "Descripción", key: "descripcion", width: 80 },
    { header: "Hash", key: "hash", width: 66 },
  ], d.eventos.map((e) => ({ id: e.id, hora: hora(e.ocurrido_en), tipo: e.tipo, descripcion: e.descripcion, hash: e.hash })));

  const buf = await wb.xlsx.writeBuffer();
  return new Response(buf as ArrayBuffer, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${base}.xlsx"`,
    },
  });
}
