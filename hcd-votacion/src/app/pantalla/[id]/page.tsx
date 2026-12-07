import type { Metadata } from "next";
import { Pantalla } from "./Pantalla";

export const metadata: Metadata = { title: "Pantalla del recinto" };

export default async function Pagina({ params }: PageProps<"/pantalla/[id]">) {
  const { id } = await params;
  return <Pantalla sesionId={id} />;
}
