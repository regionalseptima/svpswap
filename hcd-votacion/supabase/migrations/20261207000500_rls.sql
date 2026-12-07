-- =====================================================================
-- Row Level Security. Lectura pública de lo que es público; escritura
-- restringida por rol. Las operaciones con reglas de negocio no tienen
-- política de escritura: solo se pueden hacer con las RPC.
-- =====================================================================

alter table public.cuerpo enable row level security;
alter table public.interbloques enable row level security;
alter table public.bloques enable row level security;
alter table public.miembros enable row level security;
alter table public.perfiles enable row level security;
alter table public.comisiones enable row level security;
alter table public.expedientes enable row level security;
alter table public.despachos enable row level security;
alter table public.articulos enable row level security;
alter table public.sesiones enable row level security;
alter table public.sesion_padron enable row level security;
alter table public.asistencia enable row level security;
alter table public.movimientos enable row level security;
alter table public.cuartos_intermedios enable row level security;
alter table public.dispositivos_activos enable row level security;
alter table public.credenciales enable row level security;
alter table public.od_secciones enable row level security;
alter table public.od_items enable row level security;
alter table public.mociones enable row level security;
alter table public.votaciones enable row level security;
alter table public.votos enable row level security;
alter table public.votos_historial enable row level security;
alter table public.votacion_participacion enable row level security;
alter table public.votos_nominales enable row level security;
alter table public.autorizaciones_abstencion enable row level security;
alter table public.eventos enable row level security;

-- ---------------------------------------------------------------------
-- Configuración del cuerpo: lectura pública, escritura de Secretaría/admin
-- ---------------------------------------------------------------------
create policy "lectura pública" on public.cuerpo for select using (true);
create policy "secretaría edita" on public.cuerpo for update
  using (public.tiene_rol('admin', 'secretaria')) with check (public.tiene_rol('admin', 'secretaria'));

do $$
declare
  t text;
begin
  foreach t in array array['interbloques', 'bloques', 'miembros', 'comisiones', 'expedientes', 'despachos', 'articulos'] loop
    execute format('create policy "lectura pública" on public.%I for select using (true)', t);
    execute format('create policy "secretaría inserta" on public.%I for insert with check (public.tiene_rol(''admin'', ''secretaria''))', t);
    execute format('create policy "secretaría edita" on public.%I for update using (public.tiene_rol(''admin'', ''secretaria'')) with check (public.tiene_rol(''admin'', ''secretaria''))', t);
    execute format('create policy "secretaría borra" on public.%I for delete using (public.tiene_rol(''admin'', ''secretaria''))', t);
  end loop;
end
$$;

-- Los miembros no se borran (el historial los necesita): se dan de baja.
drop policy "secretaría borra" on public.miembros;
-- El vínculo con la cuenta de Auth lo maneja solo el servidor.
revoke insert, update on public.miembros from anon, authenticated;
grant insert (id, nombre, apellido, bloque_id, tipo, foto_url, activo, dado_de_baja_en) on public.miembros to authenticated;
grant update (nombre, apellido, bloque_id, tipo, foto_url, activo, dado_de_baja_en) on public.miembros to authenticated;

create policy "cada uno ve su perfil; staff ve todos" on public.perfiles for select
  using (user_id = auth.uid() or public.es_staff());
create policy "admin gestiona perfiles" on public.perfiles for all
  using (public.tiene_rol('admin')) with check (public.tiene_rol('admin'));

-- ---------------------------------------------------------------------
-- Sesiones
-- ---------------------------------------------------------------------
create policy "ver sesiones" on public.sesiones for select using (public.puede_ver_sesion(id));
create policy "secretaría crea" on public.sesiones for insert
  with check (public.tiene_rol('admin', 'secretaria') and estado = 'convocada');
-- Datos de la convocatoria: solo antes de abrir. El resto, por RPC.
create policy "secretaría edita convocada" on public.sesiones for update
  using (public.tiene_rol('admin', 'secretaria') and estado = 'convocada')
  with check (public.tiene_rol('admin', 'secretaria') and estado = 'convocada');
-- Estado, horarios y asunto en tratamiento: solo por RPC.
revoke update on public.sesiones from anon, authenticated;
grant update (numero, periodo, tipo, titulo, fecha, hora_convocada, publica, reglamento) on public.sesiones to authenticated;
create policy "secretaría borra convocada" on public.sesiones for delete
  using (public.tiene_rol('admin', 'secretaria') and estado = 'convocada'
         and not exists (select 1 from public.eventos e where e.sesion_id = sesiones.id));

do $$
declare
  t text;
begin
  foreach t in array array['sesion_padron', 'asistencia', 'movimientos', 'cuartos_intermedios', 'mociones',
                           'votaciones', 'autorizaciones_abstencion', 'od_secciones', 'od_items'] loop
    execute format('create policy "ver si se puede ver la sesión" on public.%I for select using (public.puede_ver_sesion(sesion_id))', t);
  end loop;
end
$$;

-- Orden del día: Secretaría lo arma mientras la sesión no esté levantada.
create or replace function public.sesion_editable(p_sesion uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.sesiones where id = p_sesion and estado <> 'levantada')
$$;

create policy "secretaría inserta" on public.od_secciones for insert
  with check (public.tiene_rol('admin', 'secretaria') and public.sesion_editable(sesion_id));
create policy "secretaría edita" on public.od_secciones for update
  using (public.tiene_rol('admin', 'secretaria') and public.sesion_editable(sesion_id))
  with check (public.tiene_rol('admin', 'secretaria') and public.sesion_editable(sesion_id));
create policy "secretaría borra" on public.od_secciones for delete
  using (public.tiene_rol('admin', 'secretaria') and public.sesion_editable(sesion_id));
create policy "secretaría inserta" on public.od_items for insert
  with check (public.tiene_rol('admin', 'secretaria') and public.sesion_editable(sesion_id) and estado = 'pendiente');
create policy "secretaría edita" on public.od_items for update
  using (public.tiene_rol('admin', 'secretaria') and public.sesion_editable(sesion_id))
  with check (public.tiene_rol('admin', 'secretaria') and public.sesion_editable(sesion_id));
create policy "secretaría borra pendientes" on public.od_items for delete
  using (public.tiene_rol('admin', 'secretaria') and public.sesion_editable(sesion_id) and estado = 'pendiente'
         and not exists (select 1 from public.votaciones v where v.item_id = od_items.id));
-- El estado de un asunto cambia solo por RPC (cambiar_estado_item, resultados).
revoke update on public.od_items from anon, authenticated;
grant update (seccion_id, expediente_id, titulo, posicion, regla, votacion_en_particular, notas) on public.od_items to authenticated;

-- ---------------------------------------------------------------------
-- Dispositivos y credenciales
-- ---------------------------------------------------------------------
create policy "staff y el propio miembro" on public.dispositivos_activos for select
  using (public.es_staff() or miembro_id = public.mi_miembro_id());
-- credenciales: sin políticas. Solo el servidor (service_role) las usa.

-- ---------------------------------------------------------------------
-- Votos: el secreto hasta el cierre
-- ---------------------------------------------------------------------
-- Cada miembro ve solo su propio voto. Nadie más, ni Presidencia.
create policy "ver el propio voto" on public.votos for select
  using (miembro_id = public.mi_miembro_id());
-- Un miembro solo escribe SU voto y solo si puede votar (votación abierta,
-- en término, presente, con quórum, desde su dispositivo activo y con la
-- abstención permitida).
create policy "emitir el propio voto" on public.votos for insert
  with check (miembro_id = public.mi_miembro_id() and public.puede_votar(votacion_id, opcion));
create policy "cambiar el propio voto mientras está abierta" on public.votos for update
  using (miembro_id = public.mi_miembro_id())
  with check (miembro_id = public.mi_miembro_id() and public.puede_votar(votacion_id, opcion));
-- Sin política de borrado: un voto emitido solo se puede cambiar.

create or replace function public.votacion_cerrada_visible(p_votacion uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.votaciones v
     where v.id = p_votacion and v.estado <> 'abierta' and public.puede_ver_sesion(v.sesion_id)
  )
$$;

create or replace function public.votacion_visible(p_votacion uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.votaciones v where v.id = p_votacion and public.puede_ver_sesion(v.sesion_id))
$$;

create policy "historial al cierre" on public.votos_historial for select
  using (miembro_id = public.mi_miembro_id() or public.votacion_cerrada_visible(votacion_id));
create policy "quién votó (sin el sentido)" on public.votacion_participacion for select
  using (public.votacion_visible(votacion_id));
create policy "resultado nominal" on public.votos_nominales for select
  using (public.votacion_visible(votacion_id));

-- ---------------------------------------------------------------------
-- Log de eventos
-- ---------------------------------------------------------------------
create policy "staff ve todo; el público, lo de la sesión" on public.eventos for select
  using (public.es_staff() or (categoria = 'sesion' and sesion_id is not null and public.puede_ver_sesion(sesion_id)));
-- Sin políticas de escritura: los eventos los genera la base.
revoke insert on public.eventos from anon, authenticated;
