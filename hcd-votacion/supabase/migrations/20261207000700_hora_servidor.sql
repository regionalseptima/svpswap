-- Hora del servidor: los clientes calculan su desfase para mostrar
-- temporizadores y el estado de conexión con el reloj de la base.
create or replace function public.ahora() returns timestamptz
language sql stable as $$ select now() $$;
grant execute on function public.ahora() to anon, authenticated;
