"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export interface ItemNav {
  href: string;
  etiqueta: string;
  exacto?: boolean;
}

export function NavPanel({ items }: { items: ItemNav[] }) {
  const ruta = usePathname();
  return (
    <nav className="flex gap-1 overflow-x-auto md:flex-col md:overflow-visible" aria-label="Secciones">
      {items.map((i) => {
        const activo = i.exacto ? ruta === i.href : ruta === i.href || ruta.startsWith(i.href + "/");
        return (
          <Link
            key={i.href}
            href={i.href}
            aria-current={activo ? "page" : undefined}
            className={`presionable shrink-0 rounded-lg px-3 py-2 text-sm font-medium ${
              activo ? "bg-tinta-900 text-white" : "text-texto-2 hover:bg-papel-2 hover:text-texto"
            }`}
          >
            {i.etiqueta}
          </Link>
        );
      })}
    </nav>
  );
}
