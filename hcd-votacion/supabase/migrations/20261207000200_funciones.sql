-- =====================================================================
-- Funciones auxiliares: identidad, permisos, quórum, conexión y log.
-- =====================================================================

-- ---------------------------------------------------------------------
-- Identidad del usuario actual
-- ---------------------------------------------------------------------
create or replace function public.mi_rol() returns public.rol_usuario
language sql stable security definer set search_path = public as $$
  select rol from public.perfiles where user_id = auth.uid()
$$;

create or replace function public.mi_miembro_id() returns uuid
language sql stable security definer set search_path = public as $$
  select id from public.miembros where user_id = auth.uid() and activo
$$;

create or replace function public.es_staff() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(public.mi_rol() in ('admin', 'presidencia', 'secretaria'), false)
$$;

create or replace function public.tiene_rol(variadic roles public.rol_usuario[]) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(public.mi_rol() = any (roles), false)
$$;

-- ¿La sesión de Auth de este JWT es el dispositivo activo del miembro?
create or replace function public.dispositivo_valido() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.dispositivos_activos d
    where d.miembro_id = public.mi_miembro_id()
      and d.session_id::text = coalesce(auth.jwt() ->> 'session_id', '')
  )
$$;

create or replace function public.puede_ver_sesion(p_sesion uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.sesiones s where s.id = p_sesion and s.publica)
      or public.es_staff()
      or exists (
        select 1 from public.sesion_padron p
        where p.sesion_id = p_sesion and p.miembro_id = public.mi_miembro_id()
      )
$$;

-- ---------------------------------------------------------------------
-- Reglamento de una sesión (con valores por defecto, en espejo de
-- src/lib/reglamento/defecto.ts)
-- ---------------------------------------------------------------------
create or replace function public.reglamento_de(p_sesion uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select
    jsonb_build_object(
      'quorum', jsonb_build_object('regla', 'mayoria_absoluta'),
      'presidencia', jsonb_build_object('cuentaParaQuorum', true, 'voto', 'solo_desempate', 'empateConVotoSiempre', 'doble_voto'),
      'abstencion', jsonb_build_object('modo', 'requiere_autorizacion', 'enBasePresentes', 'cuenta_como_presente'),
      'tableroPublico', 'al_cierre',
      'votoSinConexion', 'no_cuenta',
      'segundosSinConexion', 25
    )
    || coalesce(s.reglamento, '{}'::jsonb)
    || jsonb_build_object(
      'quorum', jsonb_build_object('regla', 'mayoria_absoluta') || coalesce(s.reglamento -> 'quorum', '{}'::jsonb),
      'presidencia', jsonb_build_object('cuentaParaQuorum', true, 'voto', 'solo_desempate', 'empateConVotoSiempre', 'doble_voto')
                     || coalesce(s.reglamento -> 'presidencia', '{}'::jsonb),
      'abstencion', jsonb_build_object('modo', 'requiere_autorizacion', 'enBasePresentes', 'cuenta_como_presente')
                    || coalesce(s.reglamento -> 'abstencion', '{}'::jsonb)
    )
  from public.sesiones s where s.id = p_sesion
$$;

-- ---------------------------------------------------------------------
-- Quórum (en espejo de calcularQuorum en src/lib/reglamento/calculo.ts)
-- ---------------------------------------------------------------------
create or replace function public.quorum_sesion(p_sesion uuid)
returns table (total int, presentes int, requerido int, hay boolean, presidencia_presente boolean)
language plpgsql stable security definer set search_path = public as $$
declare
  r jsonb := public.reglamento_de(p_sesion);
  v_total int;
  v_presentes int;
  v_pres_presente boolean;
  v_req int;
  num numeric;
  den numeric;
begin
  select count(*) into v_total from public.sesion_padron where sesion_id = p_sesion;
  select count(*) filter (where a.presente),
         coalesce(bool_or(a.presente and p.es_presidencia), false)
    into v_presentes, v_pres_presente
    from public.asistencia a
    join public.sesion_padron p using (sesion_id, miembro_id)
   where a.sesion_id = p_sesion;

  if v_pres_presente and not (r -> 'presidencia' ->> 'cuentaParaQuorum')::boolean then
    v_presentes := v_presentes - 1;
  end if;

  if v_total <= 0 then
    v_req := 1;
  elsif r -> 'quorum' ->> 'regla' = 'fraccion' then
    num := coalesce((r -> 'quorum' ->> 'numerador')::numeric, 1);
    den := coalesce((r -> 'quorum' ->> 'denominador')::numeric, 2);
    v_req := greatest(1, ceil(v_total * num / den)::int);
  else
    v_req := floor(v_total / 2.0)::int + 1;
  end if;

  return query select v_total, v_presentes, v_req, v_presentes >= v_req, v_pres_presente;
end
$$;

create or replace function public.hay_quorum(p_sesion uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select hay from public.quorum_sesion(p_sesion)
$$;

-- ---------------------------------------------------------------------
-- Conexión: un miembro está conectado si su dispositivo latió hace poco.
-- ---------------------------------------------------------------------
create or replace function public.esta_conectado(p_miembro uuid, p_sesion uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.dispositivos_activos d
    where d.miembro_id = p_miembro
      and d.ultimo_latido > now() - make_interval(secs => coalesce((public.reglamento_de(p_sesion) ->> 'segundosSinConexion')::int, 25))
  )
$$;

-- ---------------------------------------------------------------------
-- Log de eventos con cadena de hashes
-- ---------------------------------------------------------------------
create or replace function public.eventos_encadenar() returns trigger
language plpgsql security definer set search_path = public, extensions as $$
declare
  previo text;
begin
  -- Serializa las inserciones para que la cadena sea lineal.
  perform pg_advisory_xact_lock(727274);
  select e.hash into previo from public.eventos e order by e.id desc limit 1;
  new.ocurrido_en := clock_timestamp();
  new.hash_anterior := coalesce(previo, repeat('0', 64));
  new.hash := public.hash_evento(new.hash_anterior, new.id, new.ocurrido_en, new.tipo, new.sesion_id, new.datos);
  return new;
end
$$;

create or replace function public.hash_evento(
  p_anterior text, p_id bigint, p_ocurrido timestamptz, p_tipo text, p_sesion uuid, p_datos jsonb
) returns text
language sql immutable set search_path = public, extensions as $$
  select encode(extensions.digest(
    p_anterior || '|' || p_id || '|' || (extract(epoch from p_ocurrido) * 1000000)::bigint || '|' ||
    p_tipo || '|' || coalesce(p_sesion::text, '') || '|' || p_datos::text,
    'sha256'), 'hex')
$$;

create trigger eventos_encadenar before insert on public.eventos
  for each row execute function public.eventos_encadenar();

create or replace function public.impedir_modificacion() returns trigger
language plpgsql as $$
begin
  raise exception 'La tabla % es de solo agregado: no se puede modificar ni borrar', tg_table_name
    using errcode = '42501';
end
$$;

create trigger eventos_inmutables before update or delete on public.eventos
  for each row execute function public.impedir_modificacion();
create trigger eventos_sin_truncate before truncate on public.eventos
  for each statement execute function public.impedir_modificacion();
create trigger votos_historial_inmutables before update or delete on public.votos_historial
  for each row execute function public.impedir_modificacion();
create trigger votos_nominales_inmutables before update or delete on public.votos_nominales
  for each row execute function public.impedir_modificacion();
create trigger movimientos_inmutables before update or delete on public.movimientos
  for each row execute function public.impedir_modificacion();

revoke update, delete, truncate on public.eventos, public.votos_historial, public.votos_nominales, public.movimientos
  from anon, authenticated, service_role;

-- Verifica la cadena completa. Devuelve el primer id roto o null si está íntegra.
create or replace function public.verificar_cadena_eventos() returns bigint
language plpgsql stable security definer set search_path = public, extensions as $$
declare
  e record;
  previo text := repeat('0', 64);
begin
  for e in select * from public.eventos order by id loop
    if e.hash_anterior <> previo
       or e.hash <> public.hash_evento(e.hash_anterior, e.id, e.ocurrido_en, e.tipo, e.sesion_id, e.datos) then
      return e.id;
    end if;
    previo := e.hash;
  end loop;
  return null;
end
$$;

-- Registra un evento con el actor actual. Uso interno (RPC y triggers).
create or replace function public.registrar_evento(
  p_sesion uuid, p_tipo text, p_descripcion text, p_datos jsonb default '{}'::jsonb,
  p_categoria text default 'sesion'
) returns void
language sql security definer set search_path = public as $$
  insert into public.eventos (sesion_id, categoria, tipo, descripcion, datos, actor_user_id, actor_miembro_id)
  values (p_sesion, p_categoria, p_tipo, p_descripcion, coalesce(p_datos, '{}'::jsonb), auth.uid(), public.mi_miembro_id())
$$;
revoke execute on function public.registrar_evento(uuid, text, text, jsonb, text) from public, anon, authenticated;

create or replace function public.nombre_miembro(p_miembro uuid) returns text
language sql stable security definer set search_path = public as $$
  select apellido || ', ' || nombre from public.miembros where id = p_miembro
$$;
