-- Tablas que se sincronizan en vivo (Realtime respeta las políticas RLS).
alter publication supabase_realtime add table
  public.sesiones,
  public.asistencia,
  public.movimientos,
  public.cuartos_intermedios,
  public.od_secciones,
  public.od_items,
  public.mociones,
  public.votaciones,
  public.votos,
  public.votacion_participacion,
  public.votos_nominales,
  public.autorizaciones_abstencion,
  public.dispositivos_activos,
  public.eventos;

-- Con DELETE en Realtime hace falta la fila completa para filtrar por sesión.
alter table public.od_items replica identity full;
alter table public.od_secciones replica identity full;

-- Fotos de los miembros: lectura pública, carga de Secretaría.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fotos', 'fotos', true, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "fotos: lectura pública" on storage.objects for select
  using (bucket_id = 'fotos');
create policy "fotos: secretaría sube" on storage.objects for insert
  with check (bucket_id = 'fotos' and public.tiene_rol('admin', 'secretaria'));
create policy "fotos: secretaría reemplaza" on storage.objects for update
  using (bucket_id = 'fotos' and public.tiene_rol('admin', 'secretaria'));
create policy "fotos: secretaría borra" on storage.objects for delete
  using (bucket_id = 'fotos' and public.tiene_rol('admin', 'secretaria'));
