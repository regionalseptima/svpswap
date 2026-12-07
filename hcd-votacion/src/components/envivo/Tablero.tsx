import { PuntoColor } from "@/components/Formulario";

export type EstadoCelda =
  | "afirmativo"
  | "negativo"
  | "abstencion"
  | "voto"
  | "pendiente"
  | "ausente"
  | "sin_conexion"
  | "preside"
  | "no_voto";

const ETIQUETA: Record<EstadoCelda, string> = {
  afirmativo: "Afirmativo",
  negativo: "Negativo",
  abstencion: "Abstención",
  voto: "Votó",
  pendiente: "Sin votar",
  ausente: "Ausente",
  sin_conexion: "Sin conexión",
  preside: "Preside",
  no_voto: "No votó",
};

const CLARO: Record<EstadoCelda, string> = {
  afirmativo: "bg-afirmativo text-white",
  negativo: "bg-negativo text-white",
  abstencion: "bg-abstencion text-tinta-950",
  voto: "bg-tinta-900 text-white",
  pendiente: "bg-white text-texto ring-1 ring-linea",
  ausente: "bg-papel-2 text-texto-2/70",
  sin_conexion: "bg-papel-2 text-texto-2 ring-1 ring-dashed ring-sin-voto",
  preside: "bg-acento-claro text-tinta-800",
  no_voto: "bg-papel-2 text-texto-2",
};

const OSCURO: Record<EstadoCelda, string> = {
  afirmativo: "bg-afirmativo text-white",
  negativo: "bg-negativo text-white",
  abstencion: "bg-abstencion text-tinta-950",
  voto: "bg-white text-tinta-950",
  pendiente: "bg-white/[0.06] text-tinta-200 ring-1 ring-white/10",
  ausente: "bg-transparent text-white/30 ring-1 ring-white/5",
  sin_conexion: "bg-transparent text-tinta-200 ring-1 ring-dashed ring-white/30",
  preside: "bg-acento/30 text-white",
  no_voto: "bg-white/[0.04] text-tinta-200",
};

export interface MiembroTablero {
  miembro_id: string;
  apellido: string;
  nombre: string;
}

/** Tablero de la votación agrupado por bloque. */
export function Tablero({
  grupos,
  estadoDe,
  oscuro = false,
  compacto = false,
}: {
  grupos: { nombre: string; color: string; miembros: MiembroTablero[] }[];
  estadoDe: (miembroId: string) => EstadoCelda;
  oscuro?: boolean;
  compacto?: boolean;
}) {
  const tonos = oscuro ? OSCURO : CLARO;
  return (
    <div className={`grid gap-x-5 gap-y-4 ${compacto ? "sm:grid-cols-2" : "sm:grid-cols-2 xl:grid-cols-3"}`}>
      {grupos.map((g) => (
        <section key={g.nombre} className="min-w-0">
          <h3 className={`mb-1.5 flex items-center gap-2 text-xs font-semibold tracking-wide uppercase ${oscuro ? "text-tinta-200" : "text-texto-2"}`}>
            <PuntoColor color={g.color} className="size-2.5" />
            <span className="truncate">{g.nombre}</span>
            <span className="ml-auto tabular-nums font-medium">{g.miembros.length}</span>
          </h3>
          <ul className="grid grid-cols-2 gap-1.5">
            {g.miembros.map((m) => {
              const e = estadoDe(m.miembro_id);
              return (
                <li
                  key={m.miembro_id}
                  title={`${m.apellido}, ${m.nombre}: ${ETIQUETA[e]}`}
                  className={`flex min-w-0 items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-[13px] leading-tight transition-colors duration-300 ${tonos[e]}`}
                >
                  <span className="truncate font-medium">{m.apellido}</span>
                  <span className="shrink-0 text-[10px] font-semibold tracking-wide uppercase opacity-80">{abreviar(e)}</span>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}

function abreviar(e: EstadoCelda) {
  switch (e) {
    case "afirmativo": return "Sí";
    case "negativo": return "No";
    case "abstencion": return "Abst.";
    case "voto": return "✓";
    case "ausente": return "Aus.";
    case "sin_conexion": return "S/C";
    case "preside": return "Pres.";
    case "no_voto": return "—";
    default: return "";
  }
}

export function Leyenda({ estados, oscuro = false }: { estados: EstadoCelda[]; oscuro?: boolean }) {
  const tonos = oscuro ? OSCURO : CLARO;
  return (
    <ul className={`flex flex-wrap gap-x-4 gap-y-1.5 text-xs ${oscuro ? "text-tinta-200" : "text-texto-2"}`}>
      {estados.map((e) => (
        <li key={e} className="flex items-center gap-1.5">
          <span className={`inline-block size-3 rounded ${tonos[e]}`} /> {ETIQUETA[e]}
        </li>
      ))}
    </ul>
  );
}
