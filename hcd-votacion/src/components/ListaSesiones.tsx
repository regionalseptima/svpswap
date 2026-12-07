import Link from "next/link";
import { EstadoSesion } from "@/components/EstadoSesion";
import { fecha, nombreSesion } from "@/lib/etiquetas";

export function ListaSesiones({ sesiones }: { sesiones: { id: string; numero: number; tipo: string; periodo: number; fecha: string; estado: string; titulo: string }[] }) {
  return (
    <ul className="tarjeta divide-y divide-linea overflow-hidden">
      {sesiones.map((s) => (
        <li key={s.id}>
          <Link href={`/portal/sesiones/${s.id}`} className="flex items-center justify-between gap-4 px-4 py-3.5 hover:bg-papel/70">
            <span className="min-w-0">
              <span className="block font-semibold">{nombreSesion(s)}</span>
              <span className="block truncate text-sm text-texto-2">{fecha(s.fecha)}{s.titulo ? ` · ${s.titulo}` : ""}</span>
            </span>
            <EstadoSesion estado={s.estado} />
          </Link>
        </li>
      ))}
    </ul>
  );
}
