import type { Metadata } from "next";
import Link from "next/link";
import { PuntoColor } from "@/components/Formulario";
import { supabaseServidor } from "@/lib/supabase/servidor";

export const metadata: Metadata = { title: "Concejales" };

export default async function Pagina() {
  const sb = await supabaseServidor();
  const { data: bloques } = await sb
    .from("bloques")
    .select("id, nombre, color, orden, miembros(id, nombre, apellido, foto_url, activo, tipo)")
    .order("orden");
  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-semibold tracking-[-0.02em]">Concejales</h1>
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {(bloques ?? []).map((b) => {
          const ms = (b.miembros ?? []).filter((m) => m.activo && m.tipo === "concejal").sort((x, y) => x.apellido.localeCompare(y.apellido));
          if (ms.length === 0) return null;
          return (
            <section key={b.id} className="tarjeta overflow-hidden">
              <h2 className="flex items-center gap-2 border-b border-linea bg-papel/60 px-4 py-2.5 font-semibold">
                <PuntoColor color={b.color} className="size-3" /> {b.nombre}
                <span className="ml-auto text-sm font-normal text-texto-2">{ms.length}</span>
              </h2>
              <ul className="divide-y divide-linea">
                {ms.map((m) => (
                  <li key={m.id}>
                    <Link href={`/portal/concejales/${m.id}`} className="flex items-center gap-3 px-4 py-2.5 hover:bg-papel/70">
                      {m.foto_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={m.foto_url} alt="" className="size-8 rounded-full object-cover" />
                      ) : (
                        <span className="grid size-8 place-items-center rounded-full bg-papel-2 text-xs font-semibold text-texto-2">{m.nombre[0]}{m.apellido[0]}</span>
                      )}
                      <span>{m.apellido}, {m.nombre}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </div>
  );
}
