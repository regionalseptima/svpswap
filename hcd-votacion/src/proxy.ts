import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

/** Renueva la sesión de Supabase en cada request (cookies). */
export async function proxy(request: NextRequest) {
  let respuesta = NextResponse.next({ request });
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (lista) => {
          for (const { name, value } of lista) request.cookies.set(name, value);
          respuesta = NextResponse.next({ request });
          for (const { name, value, options } of lista) respuesta.cookies.set(name, value, options);
        },
      },
    },
  );
  await supabase.auth.getClaims();
  return respuesta;
}

export const config = {
  matcher: [
    // Todo menos estáticos, imágenes, la pantalla pública y el portal (no necesitan sesión).
    "/((?!_next/static|_next/image|favicon.ico|pantalla|portal|api/exportar|api/salud|.*\\.(?:svg|png|jpg|jpeg|webp|ico)$).*)",
  ],
};
