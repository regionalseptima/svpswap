"use client";

import { useEffect, useState } from "react";
import { Cuenta } from "@/components/envivo/Cuenta";
import { TarjetaResultado } from "@/components/envivo/Resultado";
import { Leyenda, Tablero, type EstadoCelda } from "@/components/envivo/Tablero";
import { Sello } from "@/components/Marca";
import { ESTADO_SESION, hora, horaCorta, nombreSesion } from "@/lib/etiquetas";
import { foco, useNombreCuerpo, useVotosEnVivo } from "@/lib/envivo/publico";
import { leerRegla } from "@/lib/envivo/reglas";
import { tituloItem, useAhora, useDerivados, useSesionEnVivo, type DatosSesion } from "@/lib/envivo/useSesionEnVivo";
import { etiquetaRegla, type Resultado } from "@/lib/reglamento";

type Derivados = NonNullable<ReturnType<typeof useDerivados>>;

/** Pantalla del recinto: solo lectura, pensada para un proyector o TV 16:9. */
export function Pantalla({ sesionId }: { sesionId: string }) {
  const { datos, error, conexion, desfase } = useSesionEnVivo(sesionId, { eventos: 15 });
  const ahora = useAhora(desfase, 500);
  const der = useDerivados(datos, ahora);
  const cuerpo = useNombreCuerpo();
  const votosVivos = useVotosEnVivo(datos, der?.votacionAbierta ?? null);
  const [montado, setMontado] = useState(false);
  useEffect(() => { const t = setTimeout(() => setMontado(true), 0); return () => clearTimeout(t); }, []);

  if (error) return <Fondo><p className="m-auto text-2xl text-tinta-200">{error}</p></Fondo>;
  if (!datos || !der) return <Fondo><p className="m-auto text-2xl text-tinta-200">Conectando…</p></Fondo>;
  const s = datos.sesion;
  const f = foco(datos);

  return (
    <Fondo>
      <header className="flex items-center gap-[1.2vw] border-b border-white/10 px-[2.5vw] py-[1.4vw]">
        <Sello className="size-[3.2vw] min-h-9 min-w-9" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[1.1vw] font-medium text-tinta-200">
            {cuerpo?.nombre}{cuerpo?.localidad ? ` · ${cuerpo.localidad}` : ""}
          </p>
          <h1 className="truncate text-[1.9vw] font-semibold tracking-[-0.02em]">{nombreSesion(s)}</h1>
        </div>
        <div className="text-right">
          <p className="text-[1.1vw] font-semibold">
            <span className={`mr-2 inline-block size-[0.7vw] rounded-full ${conexion === "en_vivo" ? "punto-vivo bg-afirmativo" : "bg-abstencion"}`} />
            {ESTADO_SESION[s.estado]}
          </p>
          {montado && <p className="text-[2.2vw] font-semibold tabular-nums">{hora(new Date(ahora))}</p>}
        </div>
      </header>

      <QuorumBarra datos={datos} der={der} />

      <main className="flex min-h-0 flex-1 flex-col px-[2.5vw] py-[1.8vw]">
        {s.estado === "cuarto_intermedio" ? (
          <Centro titulo="Cuarto intermedio" bajada={`${der.cuartoAbierto?.motivo || ""} Desde las ${der.cuartoAbierto ? horaCorta(der.cuartoAbierto.inicio) : ""} h`} />
        ) : s.estado === "convocada" ? (
          <Centro titulo="La sesión todavía no comenzó" bajada={`Presentes: ${der.quorum.presentes} · Quórum: ${der.quorum.requerido}`} />
        ) : s.estado === "levantada" ? (
          <Centro titulo="Sesión finalizada" bajada={s.levantada_en ? `Se levantó a las ${horaCorta(s.levantada_en)} h` : ""} />
        ) : f === "votacion" && der.votacionAbierta ? (
          <VotacionAbierta datos={datos} der={der} ahora={ahora} votosVivos={votosVivos} />
        ) : f === "resultado" && der.ultimaCerrada ? (
          <UltimoResultado datos={datos} der={der} />
        ) : der.itemActual ? (
          <div className="m-auto max-w-[80vw] text-center">
            <p className="text-[1.4vw] font-semibold tracking-[0.12em] text-acento uppercase">En tratamiento</p>
            {der.itemActual.expediente && <p className="mt-[1vw] font-mono text-[3.4vw] font-semibold">Expte. {der.itemActual.expediente.numero}</p>}
            <p className="mt-[0.8vw] text-[2.6vw] leading-tight font-medium text-balance">{tituloItem(der.itemActual)}</p>
            {der.itemActual.expediente?.autor && <p className="mt-[1vw] text-[1.4vw] text-tinta-200">{der.itemActual.expediente.autor}</p>}
          </div>
        ) : (
          <Centro titulo="Sesión en curso" bajada="" />
        )}
      </main>
    </Fondo>
  );
}

function Fondo({ children }: { children: React.ReactNode }) {
  return <div className="flex h-dvh flex-col overflow-hidden bg-tinta-950 text-white select-none">{children}</div>;
}

function Centro({ titulo, bajada }: { titulo: string; bajada: string }) {
  return (
    <div className="m-auto text-center">
      <p className="text-[4.5vw] font-semibold tracking-[-0.03em]">{titulo}</p>
      {bajada && <p className="mt-[1vw] text-[1.8vw] text-tinta-200">{bajada}</p>}
    </div>
  );
}

function QuorumBarra({ datos, der }: { datos: DatosSesion; der: Derivados }) {
  const total = datos.padron.length;
  const q = der.quorum;
  return (
    <div className="flex items-center gap-[1.5vw] px-[2.5vw] pt-[1vw] text-[1.15vw]">
      <span className={`font-semibold ${q.hay ? "text-white" : "text-red-300"}`}>{q.hay ? "Hay quórum" : "Sin quórum"}</span>
      <div className="relative h-[0.5vw] flex-1 overflow-hidden rounded-full bg-white/10">
        <div
          className="h-full rounded-full transition-[width] duration-700 ease-[var(--ease-out)]"
          style={{ width: `${(q.presentes / Math.max(1, total)) * 100}%`, background: q.hay ? "var(--color-afirmativo)" : "var(--color-negativo)" }}
        />
        <div className="absolute inset-y-0 w-[0.15vw] bg-white" style={{ left: `${(q.requerido / Math.max(1, total)) * 100}%` }} />
      </div>
      <span className="tabular-nums text-tinta-200">
        <b className="text-white">{q.presentes}</b> presentes de {total} · mínimo {q.requerido}
      </span>
    </div>
  );
}

function VotacionAbierta({
  datos,
  der,
  ahora,
  votosVivos,
}: {
  datos: DatosSesion;
  der: Derivados;
  ahora: number;
  votosVivos: Map<string, string> | null;
}) {
  const v = der.votacionAbierta!;
  const soloDesempate = datos.reglamento.presidencia.voto === "solo_desempate";
  const habilitados = datos.padron.filter((p) => der.presente.get(p.miembro_id) && !(soloDesempate && p.es_presidencia));
  const votaron = habilitados.filter((p) => der.votaron.has(p.miembro_id)).length;
  const estadoDe = (id: string): EstadoCelda => {
    if (!der.presente.get(id)) return "ausente";
    if (soloDesempate && der.presidencia?.miembro_id === id) return "preside";
    const enVivo = votosVivos?.get(id);
    if (enVivo) return enVivo as EstadoCelda;
    return der.votaron.has(id) ? "voto" : "pendiente";
  };
  return (
    <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,34fr)_minmax(0,66fr)] gap-[2.5vw]">
      <div className="flex min-w-0 flex-col">
        <p className="flex items-center gap-[0.7vw] text-[1.2vw] font-semibold tracking-[0.12em] text-red-300 uppercase">
          <span className="punto-vivo inline-block size-[0.8vw] rounded-full bg-negativo" /> Votación {v.numero} abierta
        </p>
        <h2 className="mt-[1vw] line-clamp-5 text-[2.5vw] leading-[1.12] font-semibold tracking-[-0.02em]">{v.titulo}</h2>
        <p className="mt-[1vw] text-[1.4vw] text-tinta-200">Se requiere {etiquetaRegla(leerRegla(v.regla)).toLowerCase()}</p>
        <div className="mt-auto">
          {v.cierra_en && <Cuenta cierraEn={v.cierra_en} ahora={ahora} className="block text-[7vw] leading-none" />}
          <p className="mt-[1vw] text-[4vw] leading-none font-semibold tabular-nums">
            {votaron}
            <span className="text-[2vw] text-tinta-200"> de {habilitados.length} votaron</span>
          </p>
          <div className="mt-[1vw] h-[0.6vw] overflow-hidden rounded-full bg-white/10">
            <div className="h-full rounded-full bg-white transition-[width] duration-500 ease-[var(--ease-out)]" style={{ width: `${(votaron / Math.max(1, habilitados.length)) * 100}%` }} />
          </div>
          <p className="mt-[1vw] text-[1.1vw] text-tinta-200">
            {votosVivos ? "El reglamento de esta sesión muestra los votos en vivo." : "El sentido de cada voto se conoce al cierre."}
          </p>
        </div>
      </div>
      <div className="min-w-0 overflow-hidden text-[1.05vw] [&_li]:text-[1.05vw] [&_h3]:text-[0.95vw]">
        <Tablero grupos={der.bloques} estadoDe={estadoDe} oscuro />
        <div className="mt-[1.2vw]">
          <Leyenda oscuro estados={votosVivos ? ["afirmativo", "negativo", "abstencion", "pendiente", "ausente"] : ["voto", "pendiente", "ausente", "preside"]} />
        </div>
      </div>
    </div>
  );
}

function UltimoResultado({ datos, der }: { datos: DatosSesion; der: Derivados }) {
  const v = der.ultimaCerrada!;
  const res = v.resultado as unknown as Resultado | null;
  const nom = new Map(datos.nominales.filter((n) => n.votacion_id === v.id).map((n) => [n.miembro_id, n]));
  const estadoDe = (id: string): EstadoCelda => {
    const n = nom.get(id);
    if (!n || n.motivo === "ausente") return "ausente";
    if (n.motivo === "presidencia") return "preside";
    if (n.motivo === "sin_conexion") return "sin_conexion";
    if (!n.opcion || n.motivo === "no_voto") return "no_voto";
    return n.opcion as EstadoCelda;
  };
  return (
    <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,34fr)_minmax(0,66fr)] gap-[2.5vw]">
      <div className="flex min-w-0 flex-col gap-[1.2vw]">
        <p className="text-[1.2vw] font-semibold tracking-[0.12em] text-tinta-200 uppercase">Votación {v.numero} · resultado</p>
        <h2 className="line-clamp-4 text-[2.2vw] leading-[1.12] font-semibold tracking-[-0.02em]">{v.titulo}</h2>
        {res ? (
          <div className="mt-auto">
            <TarjetaResultado resultado={res} oscuro grande />
          </div>
        ) : (
          <p className="mt-auto text-[2vw] text-tinta-200">Calculando el resultado…</p>
        )}
      </div>
      <div className="min-w-0 overflow-hidden [&_li]:text-[1.05vw] [&_h3]:text-[0.95vw]">
        <Tablero grupos={der.bloques} estadoDe={estadoDe} oscuro />
        <div className="mt-[1.2vw]">
          <Leyenda oscuro estados={["afirmativo", "negativo", "abstencion", "no_voto", "sin_conexion", "ausente", "preside"]} />
        </div>
      </div>
    </div>
  );
}
