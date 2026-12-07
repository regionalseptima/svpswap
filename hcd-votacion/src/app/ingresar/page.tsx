import type { Metadata } from "next";
import Link from "next/link";
import { Marca } from "@/components/Marca";
import { FormularioIngreso } from "./FormularioIngreso";

export const metadata: Metadata = { title: "Ingresar" };

export default async function PaginaIngreso({ searchParams }: PageProps<"/ingresar">) {
  const { codigo } = await searchParams;
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center px-5 py-10 pt-[max(2.5rem,env(safe-area-inset-top))]">
      <div className="mb-8">
        <Marca subtitulo="Votación electrónica" />
      </div>
      <h1 className="mb-1 text-2xl font-semibold tracking-[-0.02em]">Ingresar</h1>
      <p className="mb-6 text-sm text-texto-2">Escaneá el QR de tu credencial o escribí el código y el PIN.</p>
      <FormularioIngreso codigoInicial={typeof codigo === "string" ? codigo : undefined} />
      <p className="mt-10 text-center text-sm text-texto-2">
        ¿Buscás información pública? <Link href="/portal" className="font-semibold text-acento underline-offset-4 hover:underline">Ir al portal</Link>
      </p>
    </main>
  );
}
