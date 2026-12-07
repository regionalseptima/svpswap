/** Sello del Concejo: un hemiciclo de bancas estilizado. */
export function Sello({ className = "size-9" }: { className?: string }) {
  const bancas = Array.from({ length: 9 }, (_, i) => {
    const a = Math.PI - (i * Math.PI) / 8;
    return { x: 20 + Math.cos(a) * 13, y: 26 - Math.sin(a) * 13 };
  });
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden>
      <rect width="40" height="40" rx="11" fill="var(--color-tinta-900)" />
      {bancas.map((b, i) => (
        <circle key={i} cx={b.x} cy={b.y} r="2.2" fill={i === 4 ? "#ffffff" : "var(--color-tinta-400)"} />
      ))}
      <rect x="15" y="29" width="10" height="3" rx="1.5" fill="#ffffff" />
    </svg>
  );
}

export function Marca({ subtitulo }: { subtitulo?: string }) {
  return (
    <div className="flex items-center gap-3">
      <Sello />
      <div className="leading-tight">
        <div className="font-serif text-[15px] font-semibold tracking-[-0.01em]">Concejo Deliberante</div>
        {subtitulo && <div className="text-xs text-texto-2">{subtitulo}</div>}
      </div>
    </div>
  );
}
