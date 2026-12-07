import { Document, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import { ESTADO_ITEM, MOTIVO, TIPO_MOCION, fecha, hora, horaCorta, nombreSesion } from "@/lib/etiquetas";
import type { DatosActa } from "./datos";

const s = StyleSheet.create({
  pagina: { paddingTop: 48, paddingBottom: 60, paddingHorizontal: 54, fontSize: 10, fontFamily: "Helvetica", lineHeight: 1.45, color: "#111827" },
  cuerpo: { fontSize: 9, textTransform: "uppercase", letterSpacing: 1, color: "#4b5563", textAlign: "center" },
  titulo: { fontSize: 17, fontFamily: "Helvetica-Bold", textAlign: "center", marginTop: 6 },
  bajada: { textAlign: "center", color: "#4b5563", marginTop: 4, marginBottom: 14 },
  h2: { fontSize: 11.5, fontFamily: "Helvetica-Bold", marginTop: 16, marginBottom: 6, paddingBottom: 3, borderBottom: "1pt solid #d1d5db" },
  h3: { fontFamily: "Helvetica-Bold", marginTop: 8 },
  fila: { flexDirection: "row", gap: 8 },
  chico: { fontSize: 8.5, color: "#4b5563" },
  resultado: { marginTop: 4, padding: 6, backgroundColor: "#f3f4f6" },
  pie: { position: "absolute", bottom: 26, left: 54, right: 54, fontSize: 7.5, color: "#6b7280" },
});

export function ActaPdf({ d, generada }: { d: DatosActa; generada: Date }) {
  const ses = d.sesion;
  const pres = d.padron.find((p) => p.es_presidencia);
  const presentes = d.padron.filter((p) => d.presente.get(p.miembro_id)?.presente);
  const ausentes = d.padron.filter((p) => !d.presente.get(p.miembro_id)?.presente);
  const nombre = (id: string | null) => {
    const p = d.padron.find((x) => x.miembro_id === id);
    return p ? `${p.apellido}, ${p.nombre}` : "";
  };
  const lista = (xs: { apellido: string; nombre: string }[]) => xs.map((x) => `${x.apellido}, ${x.nombre}`).join("; ") || "—";
  const numeros = new Map(d.secciones.flatMap((sec) => d.items.filter((i) => i.seccion_id === sec.id)).map((i, k) => [i.id, k + 1]));
  return (
    <Document title={`Acta - ${nombreSesion(ses)}`} author={d.cuerpo?.nombre ?? ""} language="es-AR">
      <Page size="A4" style={s.pagina}>
        <Text style={s.cuerpo}>{d.cuerpo?.nombre}{d.cuerpo?.localidad ? ` - ${d.cuerpo.localidad}` : ""}</Text>
        <Text style={s.titulo}>Acta de la {nombreSesion(ses)}</Text>
        <Text style={s.bajada}>
          {fecha(ses.fecha)}
          {ses.abierta_en ? ` - Apertura ${horaCorta(ses.abierta_en)} h` : ""}
          {ses.levantada_en ? ` - Levantada ${horaCorta(ses.levantada_en)} h` : ""}
          {ses.estado !== "levantada" ? " - BORRADOR: la sesión no finalizó" : ""}
        </Text>
        {ses.titulo ? <Text>{ses.titulo}</Text> : null}
        <Text>Presidencia: {pres ? `${pres.apellido}, ${pres.nombre}` : "—"}</Text>

        <Text style={s.h2}>Asistencia</Text>
        <Text>Integran el padrón {d.padron.length} miembros. Presentes al cierre ({presentes.length}): {lista(presentes)}.</Text>
        <Text style={{ marginTop: 3 }}>Ausentes ({ausentes.length}): {lista(ausentes)}.</Text>
        {d.movimientos.length > 0 && (
          <View style={{ marginTop: 4 }}>
            <Text style={s.h3}>Ingresos y retiros</Text>
            {d.movimientos.map((m) => (
              <Text key={m.id} style={s.chico}>
                {hora(m.hora)} - {nombre(m.miembro_id)} {m.tipo === "ingreso" ? "ingresa" : "se retira"}{m.motivo ? ` (${m.motivo})` : ""}
              </Text>
            ))}
          </View>
        )}
        {d.cuartos.length > 0 && (
          <View style={{ marginTop: 4 }}>
            <Text style={s.h3}>Cuartos intermedios</Text>
            {d.cuartos.map((c) => (
              <Text key={c.id} style={s.chico}>
                De {horaCorta(c.inicio)} a {c.fin ? horaCorta(c.fin) : "—"} h{c.motivo ? `: ${c.motivo}` : ""}
              </Text>
            ))}
          </View>
        )}

        <Text style={s.h2}>Orden del día</Text>
        {d.secciones.map((sec) => (
          <View key={sec.id} wrap={false}>
            <Text style={s.h3}>{sec.titulo}</Text>
            {d.items.filter((i) => i.seccion_id === sec.id).map((i) => {
              return (
                <Text key={i.id}>
                  {numeros.get(i.id)}. {i.expediente ? `Expte. ${i.expediente.numero} - ` : ""}{i.titulo || i.expediente?.caratula} [{ESTADO_ITEM[i.estado]}]
                </Text>
              );
            })}
          </View>
        ))}

        {d.mociones.length > 0 && (
          <>
            <Text style={s.h2}>Mociones</Text>
            {d.mociones.map((m) => (
              <Text key={m.id}>
                {TIPO_MOCION[m.tipo]}{m.proponente_id ? ` de ${nombre(m.proponente_id)}` : ""}{m.beneficiario_id ? ` (a favor de ${nombre(m.beneficiario_id)})` : ""}
                {m.descripcion ? `: ${m.descripcion}` : ""} - {m.estado}
              </Text>
            ))}
          </>
        )}

        <Text style={s.h2}>Votaciones</Text>
        {d.votaciones.length === 0 && <Text>No se registraron votaciones.</Text>}
        {d.votaciones.map((v) => (
          <View key={v.id} wrap={false} style={{ marginBottom: 8 }}>
            <Text style={s.h3}>Votación {v.numero}: {v.titulo}</Text>
            <Text style={s.chico}>
              Abierta {hora(v.abierta_en)}{v.cerrada_en ? ` - cerrada ${hora(v.cerrada_en)}` : ""} - {v.reglaTexto}
              {v.estado === "anulada" ? " - ANULADA" : ""}
            </Text>
            {v.res && (
              <View style={s.resultado}>
                <Text style={{ fontFamily: "Helvetica-Bold" }}>{v.res.estado.toUpperCase()}</Text>
                <Text>{v.res.detalle}{v.desempate ? ` Desempate de Presidencia por la ${v.desempate}.` : ""}</Text>
              </View>
            )}
            {v.estado === "cerrada" && (
              <View style={{ marginTop: 3 }}>
                <Text>Por la afirmativa: {lista(v.nominal.filter((x) => x.computado && x.opcion === "afirmativo"))}.</Text>
                <Text>Por la negativa: {lista(v.nominal.filter((x) => x.computado && x.opcion === "negativo"))}.</Text>
                {v.nominal.some((x) => x.computado && x.opcion === "abstencion") && (
                  <Text>Abstenciones: {lista(v.nominal.filter((x) => x.computado && x.opcion === "abstencion"))}.</Text>
                )}
                {v.nominal.some((x) => !x.computado && x.motivo !== "ausente" && x.motivo !== "presidencia") && (
                  <Text style={s.chico}>
                    No computados:{" "}
                    {v.nominal
                      .filter((x) => !x.computado && x.motivo !== "ausente" && x.motivo !== "presidencia")
                      .map((x) => `${x.apellido}, ${x.nombre} (${x.motivo ? MOTIVO[x.motivo].toLowerCase() : ""})`)
                      .join("; ")}
                  </Text>
                )}
              </View>
            )}
          </View>
        ))}

        <Text style={s.h2}>Constancia de integridad</Text>
        <Text style={s.chico}>
          Esta acta se generó automáticamente el {fecha(generada)} a las {hora(generada)} h a partir del registro de eventos de la sesión
          ({d.eventos.length} eventos). Cada evento está encadenado con el hash SHA-256 del anterior; cualquier alteración posterior rompe la cadena.
        </Text>
        <Text style={[s.chico, { fontFamily: "Courier", marginTop: 3 }]}>Hash del último evento: {d.ultimoHash ?? "—"}</Text>
        <Text style={s.chico}>
          Verificación de la cadena completa: {d.cadenaIntegra === null ? "no disponible" : d.cadenaIntegra ? "íntegra" : "ALTERADA - revisar"}.
        </Text>

        <Text style={s.pie} fixed>
          {nombreSesion(ses)} - {fecha(ses.fecha)} - Hash final {d.ultimoHash?.slice(0, 16) ?? "—"}
        </Text>
      </Page>
    </Document>
  );
}
