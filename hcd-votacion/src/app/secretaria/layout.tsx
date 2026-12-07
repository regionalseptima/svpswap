import { Panel } from "@/components/Panel";
import { exigirRol } from "@/lib/auth/sesion";

export default async function LayoutSecretaria({ children }: LayoutProps<"/secretaria">) {
  const usuario = await exigirRol("admin", "secretaria");
  return (
    <Panel
      usuario={usuario}
      items={[
        { href: "/secretaria/sesiones", etiqueta: "Sesiones" },
        { href: "/secretaria/cuerpo", etiqueta: "Concejales y bloques" },
        { href: "/secretaria/expedientes", etiqueta: "Expedientes" },
        { href: "/secretaria/comisiones", etiqueta: "Comisiones" },
        { href: "/secretaria/reglamento", etiqueta: "Reglamento" },
        { href: "/portal/sesiones", etiqueta: "Historial y portal" },
      ]}
    >
      {children}
    </Panel>
  );
}
