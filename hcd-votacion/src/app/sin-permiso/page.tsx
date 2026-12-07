import Link from "next/link";

export default function SinPermiso() {
  return (
    <main className="mx-auto flex max-w-sm flex-1 flex-col justify-center px-5 text-center">
      <h1 className="mb-2 text-xl font-semibold">No tenés permiso para ver esta página</h1>
      <p className="mb-6 text-sm text-texto-2">Ingresá con una cuenta que tenga el rol correspondiente.</p>
      <Link href="/ingresar" className="boton-primario">Volver al ingreso</Link>
    </main>
  );
}
