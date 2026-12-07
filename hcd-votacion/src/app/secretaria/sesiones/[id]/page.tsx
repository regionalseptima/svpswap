import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { EstadoSesion } from "@/components/EstadoSesion";
import { Encabezado } from "@/components/Panel";
import { TIPO_SESION, fecha } from "@/lib/etiquetas";
import { normalizarReglamento } from "@/lib/reglamento";
import { supabaseServidor } from "@/lib/supabase/servidor";
import { AsistenciaEnVivo } from "./AsistenciaEnVivo";
import { DatosSesion } from "./DatosSesion";
import { EditorOrdenDelDia } from "./EditorOrdenDelDia";
import { EditorPadron } from "./EditorPadron";
import { GeneradorCredenciales } from "./GeneradorCredenciales";

export const metadata: Metadata = { title: "Sesión" };

const VISTAS = [
  { id: "orden", etiqueta: "Orden del día" },
  { id: "asistencia", etiqueta: "Asistencia" },
  { id: "padron", etiqueta: "Padrón" },
  { id: "credenciales", etiqueta: "Credenciales" },
  { id: "datos", etiqueta: "Datos y acta" },
] as const;

export default async function PaginaSesion({ params, searchParams }: PageProps<"/secretaria/sesiones/[id]">) {
  const { id } = await params;
  const { vista: v } = await searchParams;
  const vista = VISTAS.some((x) => x.id === v) ? (v as string) : "orden";
  const sb = await supabaseServidor();
  const { data: sesion } = await sb.from("sesiones").select("*").eq("id", id).maybeSingle();
  if (!sesion) notFound();

  const [{ data: secciones }, { data: items }, { data: padron }, { data: miembros }, { data: expedientes }, { data: bloques }] =
    await Promise.all([
      sb.from("od_secciones").select("*").eq("sesion_id", id).order("posicion"),
      sb.from("od_items").select("*, expediente:expedientes(id, numero, caratula, tipo)").eq("sesion_id", id).order("posicion"),
      sb.from("sesion_padron").select("*").eq("sesion_id", id).order("orden"),
      sb.from("miembros").select("id, nombre, apellido, bloque_id, tipo, activo").eq("activo", true).order("apellido"),
      sb.from("expedientes").select("id, numero, caratula, tipo").order("fecha_ingreso", { ascending: false }),
      sb.from("bloques").select("id, nombre, color, orden").order("orden"),
    ]);
  const reglamento = normalizarReglamento(sesion.reglamento);
  const editable = sesion.estado !== "levantada";

  return (
    <>
      <Encabezado
        volver={{ href: "/secretaria/sesiones", etiqueta: "Sesiones" }}
        titulo={
          <span className="flex flex-wrap items-center gap-3">
            {TIPO_SESION[sesion.tipo]} N.º {sesion.numero}/{sesion.periodo}
            <EstadoSesion estado={sesion.estado} />
          </span>
        }
        bajada={`${fecha(sesion.fecha)}${sesion.hora_convocada ? ` · ${sesion.hora_convocada.slice(0, 5)} h` : ""}${sesion.titulo ? ` · ${sesion.titulo}` : ""}`}
        acciones={
          <>
            <Link href={`/pantalla/${id}`} target="_blank" className="boton-secundario">Pantalla del recinto ↗</Link>
            <Link href={`/portal/sesiones/${id}`} target="_blank" className="boton-secundario">Ver en el portal ↗</Link>
          </>
        }
      />
      <div className="border-b border-linea px-5 md:px-8">
        <nav className="-mb-px flex gap-5 overflow-x-auto text-sm font-medium" aria-label="Vistas de la sesión">
          {VISTAS.map((x) => (
            <Link
              key={x.id}
              href={`?vista=${x.id}`}
              aria-current={vista === x.id ? "page" : undefined}
              className={`shrink-0 border-b-2 py-3 ${vista === x.id ? "border-tinta-900 text-texto" : "border-transparent text-texto-2 hover:text-texto"}`}
            >
              {x.etiqueta}
            </Link>
          ))}
        </nav>
      </div>
      <div className="p-5 md:p-8">
        {vista === "orden" && (
          <EditorOrdenDelDia
            sesionId={id}
            editable={editable}
            secciones={secciones ?? []}
            items={(items ?? []) as never}
            expedientes={expedientes ?? []}
            reglamento={reglamento}
          />
        )}
        {vista === "asistencia" && <AsistenciaEnVivo sesionId={id} />}
        {vista === "padron" && (
          <EditorPadron
            sesionId={id}
            editable={sesion.estado === "convocada"}
            padron={padron ?? []}
            miembros={miembros ?? []}
            bloques={bloques ?? []}
          />
        )}
        {vista === "credenciales" && (
          <GeneradorCredenciales
            sesionId={id}
            sitio={process.env.NEXT_PUBLIC_SITIO_URL ?? ""}
            padron={padron ?? []}
            editable={editable}
          />
        )}
        {vista === "datos" && <DatosSesion sesion={sesion} />}
      </div>
    </>
  );
}
