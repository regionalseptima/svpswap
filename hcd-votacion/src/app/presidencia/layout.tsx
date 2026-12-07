import { Panel } from "@/components/Panel";
import { exigirRol } from "@/lib/auth/sesion";

export default async function LayoutPresidencia({ children }: LayoutProps<"/presidencia">) {
  const usuario = await exigirRol("admin", "presidencia");
  return (
    <Panel
      usuario={usuario}
      items={[
        { href: "/presidencia", etiqueta: "Sesiones" },
        { href: "/portal/sesiones", etiqueta: "Historial y portal" },
      ]}
    >
      {children}
    </Panel>
  );
}
