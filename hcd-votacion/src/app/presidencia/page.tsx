import { exigirRol } from "@/lib/auth/sesion";
import { salir } from "@/app/ingresar/acciones";

export default async function Pagina() {
  const u = await exigirRol("admin", "presidencia");
  return (
    <main className="p-8">
      <p>Hola, {u.nombre} ({u.rol})</p>
      <form action={salir}><button className="boton-secundario mt-4">Salir</button></form>
    </main>
  );
}
