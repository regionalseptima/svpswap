-- =====================================================================
-- Funciones de negocio (RPC). Cada una valida el rol en el servidor.
-- Los mensajes de error están pensados para mostrarse tal cual al usuario.
-- =====================================================================

alter table public.sesiones add column ultimo_quorum boolean;

create or replace function public.exigir_rol(variadic roles public.rol_usuario[]) returns void
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.tiene_rol(variadic roles) then
    raise exception 'No tenés permiso para esta acción' using errcode = '42501';
  end if;
end
$$;

create or replace function public.validar_regla(p_regla jsonb) returns jsonb
language plpgsql immutable as $$
begin
  if p_regla is null
     or coalesce(p_regla ->> 'tipo', '') not in ('simple', 'absoluta', 'dos_tercios', 'tres_cuartos')
     or coalesce(p_regla ->> 'base', 'presentes') not in ('presentes', 'total') then
    raise exception 'Regla de mayoría inválida: %', p_regla;
  end if;
  return jsonb_build_object('tipo', p_regla ->> 'tipo', 'base', coalesce(p_regla ->> 'base', 'presentes'));
end
$$;

-- =====================================================================
-- Dispositivo y conexión
-- =====================================================================

-- Se llama al ingresar desde un dispositivo: lo vuelve el único activo y
-- cierra las demás sesiones de Auth del miembro.
create or replace function public.registrar_dispositivo(p_user_agent text default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  m uuid := public.mi_miembro_id();
  sid uuid := nullif(auth.jwt() ->> 'session_id', '')::uuid;
  anterior uuid;
begin
  if m is null or sid is null then
    raise exception 'Solo un miembro del cuerpo puede registrar un dispositivo' using errcode = '42501';
  end if;
  select session_id into anterior from public.dispositivos_activos where miembro_id = m;
  insert into public.dispositivos_activos (miembro_id, session_id, user_agent, conectado_en, ultimo_latido)
  values (m, sid, left(p_user_agent, 300), now(), now())
  on conflict (miembro_id) do update
    set session_id = excluded.session_id, user_agent = excluded.user_agent,
        conectado_en = excluded.conectado_en, ultimo_latido = excluded.ultimo_latido;
  -- Revoca los refresh tokens de cualquier otro dispositivo.
  delete from auth.sessions where user_id = auth.uid() and id <> sid;
  perform public.registrar_evento(null, 'dispositivo',
    public.nombre_miembro(m) || case when anterior is not null and anterior <> sid
      then ' ingresó desde un dispositivo nuevo; se cerró el anterior' else ' ingresó desde su dispositivo' end,
    jsonb_build_object('miembro_id', m), 'administrativo');
  return jsonb_build_object('servidor', now());
end
$$;

create or replace function public.latido() returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  ok boolean;
begin
  update public.dispositivos_activos
     set ultimo_latido = now()
   where miembro_id = public.mi_miembro_id()
     and session_id::text = coalesce(auth.jwt() ->> 'session_id', '');
  ok := found;
  return jsonb_build_object('servidor', now(), 'activo', ok);
end
$$;

-- =====================================================================
-- Padrón y asistencia
-- =====================================================================

create or replace function public.armar_padron(p_sesion uuid, p_miembros uuid[], p_presidencia uuid)
returns void
language plpgsql security definer set search_path = public as $$
declare
  est public.estado_sesion;
begin
  perform public.exigir_rol('admin', 'secretaria');
  select estado into est from public.sesiones where id = p_sesion for update;
  if est is null then raise exception 'La sesión no existe'; end if;
  if est <> 'convocada' then
    raise exception 'El padrón solo se puede modificar antes de abrir la sesión';
  end if;
  if p_presidencia is not null and not (p_presidencia = any (p_miembros)) then
    raise exception 'Quien preside tiene que estar en el padrón';
  end if;

  delete from public.sesion_padron where sesion_id = p_sesion;
  insert into public.sesion_padron (sesion_id, miembro_id, es_presidencia, nombre, apellido, bloque_id, bloque_nombre, bloque_color, orden)
  select p_sesion, m.id, m.id = p_presidencia, m.nombre, m.apellido, b.id, b.nombre, b.color,
         row_number() over (order by b.orden, b.nombre, m.apellido, m.nombre)
    from public.miembros m
    left join public.bloques b on b.id = m.bloque_id
   where m.id = any (p_miembros) and m.activo;
  insert into public.asistencia (sesion_id, miembro_id)
  select p_sesion, miembro_id from public.sesion_padron where sesion_id = p_sesion;

  perform public.registrar_evento(p_sesion, 'padron',
    'Se fijó el padrón de la sesión (' || cardinality(p_miembros) || ' miembros)',
    jsonb_build_object('miembros', p_miembros, 'presidencia', p_presidencia));
end
$$;

create or replace function public.dar_presente(p_sesion uuid) returns void
language plpgsql security definer set search_path = public as $$
declare
  m uuid := public.mi_miembro_id();
  est public.estado_sesion;
begin
  if m is null then raise exception 'Solo los miembros del cuerpo pueden dar el presente' using errcode = '42501'; end if;
  if not public.dispositivo_valido() then
    raise exception 'Este dispositivo ya no es el activo: ingresaste desde otro' using errcode = '42501';
  end if;
  select estado into est from public.sesiones where id = p_sesion;
  if est is null or est = 'levantada' then raise exception 'La sesión no está en curso'; end if;
  update public.asistencia
     set presente = true, origen = 'concejal', motivo = null, actualizado_en = now(), actualizado_por = auth.uid()
   where sesion_id = p_sesion and miembro_id = m and not presente;
  if not found and not exists (select 1 from public.asistencia where sesion_id = p_sesion and miembro_id = m) then
    raise exception 'No integrás el padrón de esta sesión';
  end if;
  perform public.latido();
end
$$;

create or replace function public.marcar_asistencia(p_sesion uuid, p_miembro uuid, p_presente boolean, p_motivo text default null)
returns void
language plpgsql security definer set search_path = public as $$
declare
  est public.estado_sesion;
begin
  perform public.exigir_rol('admin', 'secretaria', 'presidencia');
  select estado into est from public.sesiones where id = p_sesion;
  if est is null or est = 'levantada' then raise exception 'La sesión no está en curso'; end if;
  update public.asistencia
     set presente = p_presente, origen = case when public.mi_rol() = 'presidencia' then 'presidencia' else 'secretaria' end,
         motivo = nullif(trim(p_motivo), ''), actualizado_en = now(), actualizado_por = auth.uid()
   where sesion_id = p_sesion and miembro_id = p_miembro and presente is distinct from p_presente;
  if not found and not exists (select 1 from public.asistencia where sesion_id = p_sesion and miembro_id = p_miembro) then
    raise exception 'El miembro no integra el padrón de esta sesión';
  end if;
end
$$;

-- Registra ingresos/retiros, eventos de asistencia y cambios de quórum.
create or replace function public.asistencia_cambio() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  s public.sesiones;
  q record;
  nombre text := public.nombre_miembro(new.miembro_id);
begin
  if new.presente is not distinct from old.presente then return new; end if;
  select * into s from public.sesiones where id = new.sesion_id;

  if s.estado in ('abierta', 'cuarto_intermedio') then
    insert into public.movimientos (sesion_id, miembro_id, tipo, origen, motivo)
    values (new.sesion_id, new.miembro_id, case when new.presente then 'ingreso' else 'retiro' end, new.origen, new.motivo);
  end if;

  perform public.registrar_evento(new.sesion_id, 'asistencia',
    nombre || case
      when new.presente and new.origen = 'concejal' then ' dio el presente'
      when new.presente then ' figura presente (' || new.origen || ')'
      else ' se retiró / figura ausente (' || new.origen || ')' end
    || coalesce(' — ' || new.motivo, ''),
    jsonb_build_object('miembro_id', new.miembro_id, 'presente', new.presente, 'origen', new.origen, 'motivo', new.motivo));

  select * into q from public.quorum_sesion(new.sesion_id);
  if s.ultimo_quorum is distinct from q.hay then
    update public.sesiones set ultimo_quorum = q.hay where id = s.id;
    if s.estado in ('abierta', 'cuarto_intermedio') then
      perform public.registrar_evento(new.sesion_id, case when q.hay then 'quorum_recuperado' else 'quorum_perdido' end,
        case when q.hay then 'Se recuperó el quórum' else 'Se perdió el quórum' end
          || ' (' || q.presentes || ' presentes, se requieren ' || q.requerido || ')',
        jsonb_build_object('presentes', q.presentes, 'requerido', q.requerido));
    end if;
  end if;
  return new;
end
$$;
create trigger asistencia_cambio after update on public.asistencia
  for each row execute function public.asistencia_cambio();

-- =====================================================================
-- Estados de la sesión
-- =====================================================================

create or replace function public.sesiones_proteger() returns trigger
language plpgsql as $$
begin
  if old.estado <> 'convocada' and new.reglamento is distinct from old.reglamento then
    raise exception 'El reglamento de la sesión queda fijo una vez abierta';
  end if;
  if old.estado = 'levantada' and (new.estado <> 'levantada' or new.item_actual_id is distinct from old.item_actual_id) then
    raise exception 'La sesión ya fue levantada';
  end if;
  return new;
end
$$;
create trigger sesiones_proteger before update on public.sesiones
  for each row execute function public.sesiones_proteger();

create or replace function public.abrir_sesion(p_sesion uuid) returns void
language plpgsql security definer set search_path = public as $$
declare
  s public.sesiones;
  q record;
begin
  perform public.exigir_rol('admin', 'presidencia');
  select * into s from public.sesiones where id = p_sesion for update;
  if s.id is null then raise exception 'La sesión no existe'; end if;
  if s.estado <> 'convocada' then raise exception 'La sesión ya fue abierta'; end if;
  select * into q from public.quorum_sesion(p_sesion);
  if q.total = 0 then raise exception 'La sesión no tiene padrón'; end if;
  if not q.hay then
    raise exception 'No hay quórum para abrir la sesión: hay % presentes y se requieren %', q.presentes, q.requerido;
  end if;
  update public.sesiones
     set estado = 'abierta', abierta_en = now(), reglamento = public.reglamento_de(p_sesion),
         ultimo_quorum = true
   where id = p_sesion;
  perform public.registrar_evento(p_sesion, 'sesion_abierta',
    'Presidencia abrió la sesión con ' || q.presentes || ' presentes (quórum: ' || q.requerido || ')',
    jsonb_build_object('presentes', q.presentes, 'requerido', q.requerido, 'total', q.total));
end
$$;

create or replace function public.pasar_a_cuarto_intermedio(p_sesion uuid, p_motivo text default '') returns void
language plpgsql security definer set search_path = public as $$
begin
  perform public.exigir_rol('admin', 'presidencia');
  if exists (select 1 from public.votaciones where sesion_id = p_sesion and estado = 'abierta') then
    raise exception 'Hay una votación abierta: cerrala o anulala antes del cuarto intermedio';
  end if;
  update public.sesiones set estado = 'cuarto_intermedio' where id = p_sesion and estado = 'abierta';
  if not found then raise exception 'La sesión no está en curso'; end if;
  insert into public.cuartos_intermedios (sesion_id, motivo) values (p_sesion, coalesce(p_motivo, ''));
  perform public.registrar_evento(p_sesion, 'cuarto_intermedio',
    'La sesión pasa a cuarto intermedio' || coalesce(' — ' || nullif(trim(p_motivo), ''), ''),
    jsonb_build_object('motivo', p_motivo));
end
$$;

create or replace function public.reanudar_sesion(p_sesion uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform public.exigir_rol('admin', 'presidencia');
  update public.sesiones set estado = 'abierta' where id = p_sesion and estado = 'cuarto_intermedio';
  if not found then raise exception 'La sesión no está en cuarto intermedio'; end if;
  update public.cuartos_intermedios set fin = now() where sesion_id = p_sesion and fin is null;
  perform public.registrar_evento(p_sesion, 'sesion_reanudada', 'Se reanuda la sesión', '{}');
end
$$;

create or replace function public.levantar_sesion(p_sesion uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform public.exigir_rol('admin', 'presidencia');
  if exists (select 1 from public.votaciones where sesion_id = p_sesion and estado = 'abierta') then
    raise exception 'Hay una votación abierta: cerrala o anulala antes de levantar la sesión';
  end if;
  update public.sesiones set estado = 'levantada', levantada_en = now(), item_actual_id = null
   where id = p_sesion and estado in ('abierta', 'cuarto_intermedio');
  if not found then raise exception 'La sesión no está en curso'; end if;
  update public.cuartos_intermedios set fin = now() where sesion_id = p_sesion and fin is null;
  perform public.registrar_evento(p_sesion, 'sesion_levantada', 'Presidencia levantó la sesión', '{}');
end
$$;

create or replace function public.poner_en_tratamiento(p_item uuid) returns void
language plpgsql security definer set search_path = public as $$
declare
  it public.od_items;
  nombre text;
begin
  perform public.exigir_rol('admin', 'presidencia');
  select * into it from public.od_items where id = p_item;
  if it.id is null then raise exception 'El asunto no existe'; end if;
  if not exists (select 1 from public.sesiones where id = it.sesion_id and estado = 'abierta') then
    raise exception 'La sesión no está en curso';
  end if;
  if exists (select 1 from public.votaciones where sesion_id = it.sesion_id and estado = 'abierta') then
    raise exception 'Hay una votación abierta';
  end if;
  update public.sesiones set item_actual_id = p_item where id = it.sesion_id;
  update public.od_items set estado = 'en_tratamiento' where id = p_item and estado = 'pendiente';
  select coalesce(e.numero || ' — ', '') || coalesce(nullif(it.titulo, ''), e.caratula) into nombre
    from (select 1) x left join public.expedientes e on e.id = it.expediente_id;
  perform public.registrar_evento(it.sesion_id, 'en_tratamiento', 'En tratamiento: ' || nombre,
    jsonb_build_object('item_id', p_item, 'expediente_id', it.expediente_id));
end
$$;

create or replace function public.cambiar_estado_item(p_item uuid, p_estado public.estado_item) returns void
language plpgsql security definer set search_path = public as $$
declare
  it public.od_items;
begin
  perform public.exigir_rol('admin', 'presidencia', 'secretaria');
  update public.od_items set estado = p_estado where id = p_item returning * into it;
  if it.id is null then raise exception 'El asunto no existe'; end if;
  perform public.registrar_evento(it.sesion_id, 'estado_asunto',
    'El asunto pasa a estado "' || replace(p_estado::text, '_', ' ') || '"',
    jsonb_build_object('item_id', p_item, 'estado', p_estado));
end
$$;

-- Reordena el orden del día en una sola operación.
-- p_orden: [{"id": uuid, "seccion_id": uuid, "posicion": int}, ...] para ítems
-- p_secciones: [{"id": uuid, "posicion": int}, ...]
create or replace function public.reordenar_orden_del_dia(p_sesion uuid, p_secciones jsonb, p_items jsonb) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform public.exigir_rol('admin', 'secretaria');
  if exists (select 1 from public.sesiones where id = p_sesion and estado = 'levantada') then
    raise exception 'La sesión ya fue levantada';
  end if;
  update public.od_secciones s set posicion = (x ->> 'posicion')::int
    from jsonb_array_elements(coalesce(p_secciones, '[]')) x
   where s.id = (x ->> 'id')::uuid and s.sesion_id = p_sesion;
  update public.od_items i set posicion = (x ->> 'posicion')::int, seccion_id = (x ->> 'seccion_id')::uuid
    from jsonb_array_elements(coalesce(p_items, '[]')) x
   where i.id = (x ->> 'id')::uuid and i.sesion_id = p_sesion
     and exists (select 1 from public.od_secciones s where s.id = (x ->> 'seccion_id')::uuid and s.sesion_id = p_sesion);
  perform public.registrar_evento(p_sesion, 'orden_del_dia', 'Secretaría reordenó el orden del día', '{}');
end
$$;

create or replace function public.od_items_log() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  r public.od_items := coalesce(new, old);
  nombre text;
begin
  select coalesce(e.numero || ' — ', '') || coalesce(nullif(r.titulo, ''), e.caratula, '') into nombre
    from (select 1) x left join public.expedientes e on e.id = r.expediente_id;
  if tg_op = 'INSERT' then
    perform public.registrar_evento(r.sesion_id, 'orden_del_dia', 'Se incorporó al orden del día: ' || nombre, jsonb_build_object('item_id', r.id));
  elsif tg_op = 'DELETE' then
    if exists (select 1 from public.sesiones where id = r.sesion_id) then
      perform public.registrar_evento(r.sesion_id, 'orden_del_dia', 'Se quitó del orden del día: ' || nombre, jsonb_build_object('item_id', r.id));
    end if;
  end if;
  return null;
end
$$;
create trigger od_items_log after insert or delete on public.od_items
  for each row execute function public.od_items_log();

-- =====================================================================
-- Mociones
-- =====================================================================

create or replace function public.crear_mocion(
  p_sesion uuid, p_tipo public.tipo_mocion, p_descripcion text, p_regla jsonb,
  p_item uuid default null, p_proponente uuid default null, p_beneficiario uuid default null
) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  nueva uuid;
begin
  perform public.exigir_rol('admin', 'presidencia', 'secretaria');
  if not exists (select 1 from public.sesiones where id = p_sesion and estado = 'abierta') then
    raise exception 'La sesión no está en curso';
  end if;
  if p_tipo = 'autorizacion_abstencion' and p_beneficiario is null then
    raise exception 'Indicá quién pide autorización para abstenerse';
  end if;
  insert into public.mociones (sesion_id, item_id, tipo, descripcion, proponente_id, beneficiario_id, regla)
  values (p_sesion, p_item, p_tipo, coalesce(p_descripcion, ''), p_proponente, p_beneficiario, public.validar_regla(p_regla))
  returning id into nueva;
  perform public.registrar_evento(p_sesion, 'mocion',
    'Moción ' || replace(p_tipo::text, '_', ' ')
      || coalesce(' de ' || public.nombre_miembro(p_proponente), '')
      || coalesce(': ' || nullif(trim(p_descripcion), ''), ''),
    jsonb_build_object('mocion_id', nueva, 'tipo', p_tipo, 'item_id', p_item, 'regla', p_regla));
  return nueva;
end
$$;

create or replace function public.retirar_mocion(p_mocion uuid) returns void
language plpgsql security definer set search_path = public as $$
declare
  mo public.mociones;
begin
  perform public.exigir_rol('admin', 'presidencia', 'secretaria');
  update public.mociones set estado = 'retirada' where id = p_mocion and estado = 'propuesta' returning * into mo;
  if mo.id is null then raise exception 'Solo se puede retirar una moción que no se está votando'; end if;
  perform public.registrar_evento(mo.sesion_id, 'mocion_retirada', 'Se retiró la moción ' || replace(mo.tipo::text, '_', ' '),
    jsonb_build_object('mocion_id', p_mocion));
end
$$;

create or replace function public.autorizar_abstencion(p_sesion uuid, p_miembro uuid, p_item uuid default null, p_votacion uuid default null)
returns void
language plpgsql security definer set search_path = public as $$
begin
  perform public.exigir_rol('admin', 'presidencia');
  if p_item is null and p_votacion is null then raise exception 'Indicá el asunto o la votación'; end if;
  insert into public.autorizaciones_abstencion (sesion_id, miembro_id, item_id, votacion_id)
  values (p_sesion, p_miembro, p_item, p_votacion);
  perform public.registrar_evento(p_sesion, 'abstencion_autorizada',
    'El cuerpo autorizó a ' || public.nombre_miembro(p_miembro) || ' a abstenerse',
    jsonb_build_object('miembro_id', p_miembro, 'item_id', p_item, 'votacion_id', p_votacion));
end
$$;

-- =====================================================================
-- Votación
-- =====================================================================

-- Devuelve null si el miembro puede emitir ese voto; si no, el motivo.
create or replace function public.motivo_no_puede_votar(
  p_votacion uuid, p_opcion public.opcion_voto, p_miembro uuid, p_via public.via_voto
) returns text
language plpgsql stable security definer set search_path = public as $$
declare
  v public.votaciones;
  s public.sesiones;
  pad public.sesion_padron;
  pres boolean;
  r jsonb;
  item uuid;
begin
  select * into v from public.votaciones where id = p_votacion;
  if v.id is null then return 'La votación no existe'; end if;
  if v.estado <> 'abierta' then return 'La votación no está abierta'; end if;
  if v.cierra_en is not null and now() > v.cierra_en then return 'Terminó el tiempo para votar'; end if;
  select * into s from public.sesiones where id = v.sesion_id;
  if s.estado <> 'abierta' then return 'La sesión no está en curso'; end if;
  select * into pad from public.sesion_padron where sesion_id = v.sesion_id and miembro_id = p_miembro;
  if pad.miembro_id is null then return 'No integrás el padrón de esta sesión'; end if;
  select presente into pres from public.asistencia where sesion_id = v.sesion_id and miembro_id = p_miembro;
  if not coalesce(pres, false) then return 'Tenés que estar presente para votar'; end if;
  r := public.reglamento_de(v.sesion_id);
  if pad.es_presidencia and r -> 'presidencia' ->> 'voto' = 'solo_desempate' then
    return 'Presidencia solo vota para desempatar';
  end if;
  if not public.hay_quorum(v.sesion_id) then return 'Sin quórum: la votación está suspendida'; end if;
  if p_via = 'dispositivo' and not public.dispositivo_valido() then
    return 'Este dispositivo ya no es el activo: ingresaste desde otro';
  end if;
  if p_opcion = 'abstencion' then
    if r -> 'abstencion' ->> 'modo' = 'no_permitida' then
      return 'El reglamento no admite abstenciones';
    elsif r -> 'abstencion' ->> 'modo' = 'requiere_autorizacion' then
      item := coalesce(v.item_id, (select mo.item_id from public.mociones mo where mo.id = v.mocion_id));
      if not exists (
        select 1 from public.autorizaciones_abstencion a
         where a.miembro_id = p_miembro and a.sesion_id = v.sesion_id
           and (a.votacion_id = v.id or (item is not null and a.item_id = item))
      ) then
        return 'Para abstenerte necesitás autorización del cuerpo';
      end if;
    end if;
  end if;
  return null;
end
$$;

create or replace function public.puede_votar(p_votacion uuid, p_opcion public.opcion_voto) returns boolean
language sql stable security definer set search_path = public as $$
  select public.mi_miembro_id() is not null
     and public.motivo_no_puede_votar(p_votacion, p_opcion, public.mi_miembro_id(), 'dispositivo') is null
$$;

-- Fija marca de hora y vía del voto (un cliente no puede falsearlas).
create or replace function public.votos_preparar() returns trigger
language plpgsql as $$
begin
  new.emitido_en := now();
  if current_user in ('authenticated', 'anon') then new.via := 'dispositivo'; end if;
  return new;
end
$$;
create trigger votos_preparar before insert or update on public.votos
  for each row execute function public.votos_preparar();

create or replace function public.votos_registrar() returns trigger
language plpgsql security definer set search_path = public, extensions as $$
declare
  hid bigint;
  v public.votaciones;
begin
  insert into public.votos_historial (votacion_id, miembro_id, opcion, via)
  values (new.votacion_id, new.miembro_id, new.opcion, new.via) returning id into hid;
  insert into public.votacion_participacion (votacion_id, miembro_id)
  values (new.votacion_id, new.miembro_id) on conflict do nothing;
  select * into v from public.votaciones where id = new.votacion_id;
  -- El evento no revela el sentido del voto: guarda un compromiso (hash)
  -- verificable contra votos_historial una vez cerrada la votación.
  perform public.registrar_evento(v.sesion_id, case when tg_op = 'INSERT' then 'voto' else 'voto_cambiado' end,
    public.nombre_miembro(new.miembro_id) || case when tg_op = 'INSERT' then ' votó' else ' cambió su voto' end
      || ' (votación ' || v.numero || ')',
    jsonb_build_object('votacion_id', new.votacion_id, 'miembro_id', new.miembro_id, 'historial_id', hid,
      'compromiso', encode(extensions.digest(hid || '|' || new.votacion_id || '|' || new.miembro_id || '|' || new.opcion, 'sha256'), 'hex')));
  return null;
end
$$;
create trigger votos_registrar after insert or update on public.votos
  for each row execute function public.votos_registrar();

create or replace function public.emitir_voto(p_votacion uuid, p_opcion public.opcion_voto) returns jsonb
language plpgsql security invoker set search_path = public as $$
declare
  m uuid := public.mi_miembro_id();
  motivo text;
begin
  if m is null then raise exception 'Solo los miembros del cuerpo pueden votar' using errcode = '42501'; end if;
  motivo := public.motivo_no_puede_votar(p_votacion, p_opcion, m, 'dispositivo');
  if motivo is not null then raise exception '%', motivo; end if;
  perform public.latido();
  -- La política RLS de "votos" vuelve a validar todo esto.
  insert into public.votos (votacion_id, miembro_id, opcion)
  values (p_votacion, m, p_opcion)
  on conflict (votacion_id, miembro_id) do update set opcion = excluded.opcion
  where public.votos.opcion is distinct from excluded.opcion;
  return jsonb_build_object('opcion', p_opcion, 'servidor', now());
end
$$;

create or replace function public.emitir_voto_presidencia(p_votacion uuid, p_opcion public.opcion_voto) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v public.votaciones;
  pm uuid;
  motivo text;
begin
  perform public.exigir_rol('admin', 'presidencia');
  select * into v from public.votaciones where id = p_votacion;
  select miembro_id into pm from public.sesion_padron where sesion_id = v.sesion_id and es_presidencia;
  if pm is null then raise exception 'El padrón no indica quién preside'; end if;
  motivo := public.motivo_no_puede_votar(p_votacion, p_opcion, pm, 'presidencia');
  if motivo is not null then raise exception '%', motivo; end if;
  insert into public.votos (votacion_id, miembro_id, opcion, via)
  values (p_votacion, pm, p_opcion, 'presidencia')
  on conflict (votacion_id, miembro_id) do update set opcion = excluded.opcion, via = excluded.via
  where public.votos.opcion is distinct from excluded.opcion;
  return jsonb_build_object('opcion', p_opcion, 'servidor', now());
end
$$;

create or replace function public.abrir_votacion(
  p_sesion uuid, p_modalidad public.modalidad_votacion, p_titulo text, p_regla jsonb,
  p_item uuid default null, p_mocion uuid default null, p_articulo uuid default null,
  p_segundos int default null
) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  q record;
  nueva uuid;
  num int;
begin
  perform public.exigir_rol('admin', 'presidencia');
  perform 1 from public.sesiones where id = p_sesion and estado = 'abierta' for update;
  if not found then raise exception 'La sesión no está en curso'; end if;
  if exists (select 1 from public.votaciones where sesion_id = p_sesion and estado = 'abierta') then
    raise exception 'Ya hay una votación abierta';
  end if;
  select * into q from public.quorum_sesion(p_sesion);
  if not q.hay then
    raise exception 'Sin quórum no se puede votar: hay % presentes y se requieren %', q.presentes, q.requerido;
  end if;
  if p_segundos is not null and (p_segundos < 10 or p_segundos > 3600) then
    raise exception 'El temporizador debe estar entre 10 segundos y una hora';
  end if;
  if p_mocion is not null and not exists (select 1 from public.mociones where id = p_mocion and sesion_id = p_sesion and estado = 'propuesta') then
    raise exception 'La moción no está disponible para votar';
  end if;
  select coalesce(max(numero), 0) + 1 into num from public.votaciones where sesion_id = p_sesion;
  insert into public.votaciones (sesion_id, numero, item_id, mocion_id, articulo_id, modalidad, titulo, regla, cierra_en, abierta_por)
  values (p_sesion, num, p_item, p_mocion, p_articulo, p_modalidad, coalesce(nullif(trim(p_titulo), ''), 'Votación ' || num),
          public.validar_regla(p_regla),
          case when p_segundos is null then null else now() + make_interval(secs => p_segundos) end,
          auth.uid())
  returning id into nueva;
  if p_mocion is not null then update public.mociones set estado = 'en_votacion' where id = p_mocion; end if;
  perform public.registrar_evento(p_sesion, 'votacion_abierta',
    'Se abre la votación ' || num || ': ' || coalesce(nullif(trim(p_titulo), ''), '') ||
      coalesce(' (temporizador ' || p_segundos || ' s)', ''),
    jsonb_build_object('votacion_id', nueva, 'numero', num, 'regla', p_regla, 'modalidad', p_modalidad,
                       'item_id', p_item, 'mocion_id', p_mocion, 'articulo_id', p_articulo, 'segundos', p_segundos));
  return nueva;
end
$$;

-- Datos de entrada para calcular el resultado (src/lib/reglamento: calcularResultado).
create or replace function public.datos_resultado(p_votacion uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  v public.votaciones;
  r jsonb;
begin
  if not (public.es_staff() or coalesce(auth.role(), '') = 'service_role') then
    raise exception 'No tenés permiso para esta acción' using errcode = '42501';
  end if;
  select * into v from public.votaciones where id = p_votacion;
  if v.estado <> 'cerrada' then raise exception 'La votación no está cerrada'; end if;
  r := public.reglamento_de(v.sesion_id);
  return jsonb_build_object(
    'reglamento', r,
    'regla', v.regla,
    'totalCuerpo', v.total_cuerpo,
    'presentes', v.presentes,
    'presidenciaPresente', v.presidencia_presente,
    'votos', (
      select jsonb_build_object(
        'afirmativo', count(*) filter (where opcion = 'afirmativo'),
        'negativo', count(*) filter (where opcion = 'negativo'),
        'abstencion', count(*) filter (where opcion = 'abstencion'))
      from public.votos_nominales where votacion_id = p_votacion and computado and not es_presidencia),
    'votoPresidencia', (
      select opcion from public.votos_nominales where votacion_id = p_votacion and computado and es_presidencia),
    'desempate', v.desempate
  );
end
$$;

create or replace function public.cerrar_votacion(p_votacion uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v public.votaciones;
  r jsonb;
  q record;
  presentes_brutos int;
begin
  perform public.exigir_rol('admin', 'presidencia');
  select * into v from public.votaciones where id = p_votacion for update;
  if v.id is null then raise exception 'La votación no existe'; end if;
  if v.estado <> 'abierta' then raise exception 'La votación no está abierta'; end if;
  select * into q from public.quorum_sesion(v.sesion_id);
  if not q.hay then
    raise exception 'Sin quórum no se puede cerrar la votación (% presentes, se requieren %). Esperá que se recupere o anulala.', q.presentes, q.requerido;
  end if;
  r := public.reglamento_de(v.sesion_id);
  select count(*) into presentes_brutos from public.asistencia where sesion_id = v.sesion_id and presente;

  insert into public.votos_nominales (votacion_id, miembro_id, opcion, computado, motivo, es_presidencia, nombre, apellido, bloque_nombre, bloque_color)
  select p_votacion, p.miembro_id, vo.opcion,
         c.motivo is null,
         c.motivo,
         p.es_presidencia, p.nombre, p.apellido, p.bloque_nombre, p.bloque_color
    from public.sesion_padron p
    join public.asistencia a using (sesion_id, miembro_id)
    left join public.votos vo on vo.votacion_id = p_votacion and vo.miembro_id = p.miembro_id
    cross join lateral (
      select case
        when p.es_presidencia and r -> 'presidencia' ->> 'voto' = 'solo_desempate' then 'presidencia'::public.motivo_no_computado
        when not a.presente then 'ausente'
        when vo.opcion is null then 'no_voto'
        when vo.via = 'dispositivo' and r ->> 'votoSinConexion' = 'no_cuenta'
             and not public.esta_conectado(p.miembro_id, v.sesion_id) then 'sin_conexion'
        else null end as motivo
    ) c
   where p.sesion_id = v.sesion_id;

  update public.votaciones
     set estado = 'cerrada', cerrada_en = now(), cerrada_por = auth.uid(),
         total_cuerpo = q.total, presentes = presentes_brutos, presidencia_presente = q.presidencia_presente
   where id = p_votacion;

  perform public.registrar_evento(v.sesion_id, 'votacion_cerrada',
    'Se cierra la votación ' || v.numero,
    jsonb_build_object('votacion_id', p_votacion, 'nominal', (
      select jsonb_agg(jsonb_build_object('miembro_id', miembro_id, 'opcion', opcion, 'computado', computado, 'motivo', motivo) order by apellido, nombre)
        from public.votos_nominales where votacion_id = p_votacion)));
  return public.datos_resultado(p_votacion);
end
$$;

create or replace function public.anular_votacion(p_votacion uuid, p_motivo text) returns void
language plpgsql security definer set search_path = public as $$
declare
  v public.votaciones;
begin
  perform public.exigir_rol('admin', 'presidencia');
  update public.votaciones set estado = 'anulada', cerrada_en = now(), cerrada_por = auth.uid()
   where id = p_votacion and estado = 'abierta' returning * into v;
  if v.id is null then raise exception 'Solo se puede anular una votación abierta'; end if;
  if v.mocion_id is not null then update public.mociones set estado = 'propuesta' where id = v.mocion_id; end if;
  perform public.registrar_evento(v.sesion_id, 'votacion_anulada',
    'Se anula la votación ' || v.numero || coalesce(' — ' || nullif(trim(p_motivo), ''), ''),
    jsonb_build_object('votacion_id', p_votacion, 'motivo', p_motivo));
end
$$;

create or replace function public.registrar_desempate(p_votacion uuid, p_opcion public.opcion_voto) returns void
language plpgsql security definer set search_path = public as $$
declare
  v public.votaciones;
begin
  perform public.exigir_rol('admin', 'presidencia');
  if p_opcion = 'abstencion' then raise exception 'El desempate tiene que ser afirmativo o negativo'; end if;
  select * into v from public.votaciones where id = p_votacion for update;
  if v.estado <> 'cerrada' or coalesce(v.resultado ->> 'estado', '') <> 'empate' or v.desempate is not null then
    raise exception 'Esta votación no está pendiente de desempate';
  end if;
  update public.votaciones set desempate = p_opcion where id = p_votacion;
  perform public.registrar_evento(v.sesion_id, 'desempate',
    'Presidencia desempata por la ' || p_opcion || ' (votación ' || v.numero || ')',
    jsonb_build_object('votacion_id', p_votacion, 'opcion', p_opcion));
end
$$;

-- Guarda el resultado calculado en el servidor de la aplicación y aplica sus
-- efectos. Solo puede llamarla el servidor (service_role).
create or replace function public.registrar_resultado(p_votacion uuid, p_resultado jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare
  v public.votaciones;
  mo public.mociones;
  it public.od_items;
  est text := p_resultado ->> 'estado';
begin
  if est not in ('aprobado', 'rechazado', 'empate') then raise exception 'Resultado inválido'; end if;
  select * into v from public.votaciones where id = p_votacion for update;
  if v.estado <> 'cerrada' then raise exception 'La votación no está cerrada'; end if;
  if v.resultado is not null and v.resultado ->> 'estado' <> 'empate' then
    raise exception 'El resultado de esta votación ya fue registrado';
  end if;
  update public.votaciones set resultado = p_resultado where id = p_votacion;

  if est <> 'empate' then
    if v.mocion_id is not null then
      update public.mociones set estado = case when est = 'aprobado' then 'aprobada' else 'rechazada' end::public.estado_mocion
       where id = v.mocion_id returning * into mo;
      if est = 'aprobado' then
        if mo.tipo = 'autorizacion_abstencion' then
          insert into public.autorizaciones_abstencion (sesion_id, miembro_id, item_id, mocion_id)
          values (mo.sesion_id, mo.beneficiario_id, mo.item_id, mo.id);
        elsif mo.tipo = 'vuelta_a_comision' and mo.item_id is not null then
          update public.od_items set estado = 'vuelta_a_comision' where id = mo.item_id;
        elsif mo.tipo = 'de_preferencia' and mo.item_id is not null then
          update public.od_items set estado = 'con_preferencia' where id = mo.item_id;
        end if;
      end if;
    elsif v.item_id is not null and v.modalidad in ('general', 'unica') then
      select * into it from public.od_items where id = v.item_id;
      update public.od_items
         set estado = case
           when est = 'rechazado' then 'rechazado'
           when v.modalidad = 'general' and it.votacion_en_particular then 'aprobado_en_general'
           else 'aprobado' end::public.estado_item
       where id = v.item_id;
    end if;
  end if;

  perform public.registrar_evento(v.sesion_id, 'resultado',
    'Votación ' || v.numero || ': ' || coalesce(p_resultado ->> 'detalle', upper(est)),
    jsonb_build_object('votacion_id', p_votacion, 'resultado', p_resultado));
end
$$;

-- Si la sesión permite tablero en vivo, devuelve los votos de una votación abierta.
create or replace function public.votos_en_vivo(p_votacion uuid)
returns table (miembro_id uuid, opcion public.opcion_voto)
language sql stable security definer set search_path = public as $$
  select vo.miembro_id, vo.opcion
    from public.votos vo
    join public.votaciones v on v.id = vo.votacion_id
   where vo.votacion_id = p_votacion
     and public.puede_ver_sesion(v.sesion_id)
     and public.reglamento_de(v.sesion_id) ->> 'tableroPublico' = 'en_vivo'
$$;

-- =====================================================================
-- Permisos de ejecución
-- =====================================================================
revoke execute on function public.registrar_resultado(uuid, jsonb) from public, anon, authenticated;
grant execute on function public.registrar_resultado(uuid, jsonb) to service_role;
revoke execute on function public.motivo_no_puede_votar(uuid, public.opcion_voto, uuid, public.via_voto) from public, anon;
revoke execute on function public.asistencia_cambio() from public, anon, authenticated;
revoke execute on function public.votos_registrar() from public, anon, authenticated;
revoke execute on function public.od_items_log() from public, anon, authenticated;
