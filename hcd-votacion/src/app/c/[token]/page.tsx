import type { Metadata } from "next";
import { Marca } from "@/components/Marca";
import { FormularioToken } from "./FormularioToken";

export const metadata: Metadata = { title: "Link personal", robots: { index: false } };

/**
 * El link no ingresa solo al abrirse: las vistas previas de mensajería lo
 * visitan y consumirían la credencial de un solo uso. Hace falta un toque.
 */
export default async function PaginaLinkPersonal({ params }: PageProps<"/c/[token]">) {
  const { token } = await params;
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center px-5 py-10">
      <div className="mb-8"><Marca subtitulo="Votación electrónica" /></div>
      <h1 className="mb-2 text-2xl font-semibold tracking-[-0.02em]">Tu link personal</h1>
      <p className="mb-6 text-sm text-texto-2">
        Al ingresar, este celular queda como tu único dispositivo activo. Si estabas conectado en otro, esa sesión se cierra.
      </p>
      <FormularioToken token={token} />
    </main>
  );
}
