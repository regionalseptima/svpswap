import Link from "next/link";
import { Marca } from "@/components/Marca";
import { supabaseServidor } from "@/lib/supabase/servidor";

export default async function LayoutPortal({ children }: LayoutProps<"/portal">) {
  const sb = await supabaseServidor();
  const { data: cuerpo } = await sb.from("cuerpo").select("nombre, localidad").maybeSingle();
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="material sticky top-0 z-30 border-b border-linea/70">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-5 py-3">
          <Link href="/portal"><Marca subtitulo={cuerpo?.localidad || "Portal público"} /></Link>
          <nav className="flex gap-5 text-sm font-medium text-texto-2" aria-label="Portal">
            <Link className="hover:text-texto" href="/portal/sesiones">Sesiones</Link>
            <Link className="hover:text-texto" href="/portal/expedientes">Expedientes</Link>
            <Link className="hover:text-texto" href="/portal/concejales">Concejales</Link>
          </nav>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-8">{children}</main>
      <footer className="border-t border-linea px-5 py-6 text-center text-xs text-texto-2">
        {cuerpo?.nombre} · Información pública de sesiones y votaciones. Los votos nominales se publican al cierre de cada votación.
      </footer>
    </div>
  );
}
