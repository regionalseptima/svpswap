import { ESTADO_SESION } from "@/lib/etiquetas";

export function EstadoSesion({ estado }: { estado: string }) {
  const tono: Record<string, string> = {
    convocada: "bg-acento-claro text-tinta-800",
    abierta: "bg-afirmativo-claro text-afirmativo",
    cuarto_intermedio: "bg-abstencion-claro text-[#7a4f0f]",
    levantada: "bg-papel-2 text-texto-2",
  };
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${tono[estado]}`}>
      {estado === "abierta" && <span className="punto-vivo size-1.5 rounded-full bg-current" />}
      {ESTADO_SESION[estado]}
    </span>
  );
}

