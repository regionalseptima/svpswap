import Link from "next/link";
import { salir } from "@/app/ingresar/acciones";
import type { Usuario } from "@/lib/auth/sesion";
import { Marca } from "./Marca";
import { NavPanel, type ItemNav } from "./NavPanel";

const ROL: Record<string, string> = {
  admin: "Administración",
  presidencia: "Presidencia",
  secretaria: "Secretaría",
  concejal: "Concejal",
};

export function Panel({ usuario, items, children }: { usuario: Usuario; items: ItemNav[]; children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col md:flex-row">
      <aside className="border-b border-linea bg-papel-2/60 p-4 md:sticky md:top-0 md:h-dvh md:w-60 md:shrink-0 md:border-r md:border-b-0 md:p-5">
        <div className="mb-4 flex items-center justify-between md:mb-8 md:block">
          <Link href="/portal"><Marca subtitulo={ROL[usuario.rol ?? ""] ?? ""} /></Link>
        </div>
        <NavPanel items={items} />
        <div className="mt-6 hidden border-t border-linea pt-4 text-sm md:block">
          <div className="truncate font-medium">{usuario.nombre}</div>
          <form action={salir}>
            <button className="mt-1 text-texto-2 underline-offset-4 hover:underline">Cerrar sesión</button>
          </form>
        </div>
      </aside>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

export function Encabezado({
  titulo,
  bajada,
  acciones,
  volver,
}: {
  titulo: React.ReactNode;
  bajada?: React.ReactNode;
  acciones?: React.ReactNode;
  volver?: { href: string; etiqueta: string };
}) {
  return (
    <header className="material sticky top-0 z-20 border-b border-linea/70 px-5 py-4 md:px-8">
      {volver && (
        <Link href={volver.href} className="mb-1 inline-block text-xs font-semibold text-acento">
          ← {volver.etiqueta}
        </Link>
      )}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-xl font-semibold tracking-[-0.015em] md:text-2xl">{titulo}</h1>
          {bajada && <div className="mt-0.5 text-sm text-texto-2">{bajada}</div>}
        </div>
        {acciones && <div className="flex flex-wrap gap-2">{acciones}</div>}
      </div>
    </header>
  );
}
