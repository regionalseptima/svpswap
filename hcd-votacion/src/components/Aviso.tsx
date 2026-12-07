export function Aviso({
  tono = "error",
  children,
}: {
  tono?: "error" | "info" | "ok" | "alerta";
  children: React.ReactNode;
}) {
  const estilos = {
    error: "border-negativo/25 bg-negativo-claro text-negativo",
    info: "border-acento/20 bg-acento-claro text-tinta-800",
    ok: "border-afirmativo/25 bg-afirmativo-claro text-afirmativo",
    alerta: "border-abstencion/30 bg-abstencion-claro text-[#7a4f0f]",
  }[tono];
  return (
    <div role={tono === "error" ? "alert" : "status"} className={`aparecer rounded-xl border px-3.5 py-2.5 text-sm font-medium ${estilos}`}>
      {children}
    </div>
  );
}
