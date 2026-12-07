-- Pruebas de seguridad y reglas de negocio en la base (pgTAP).
-- Se ejecutan con: npx supabase test db
begin;
create extension if not exists pgtap with schema extensions;
select plan(41);

-- ---------------------------------------------------------------------
-- Preparación: cuentas de Auth para los 24 concejales del seed, cada una
-- con su dispositivo activo (session_id = 9000...NN).
-- ---------------------------------------------------------------------
insert into auth.users (id, email, aud, role)
select ('80000000-0000-4000-a000-' || lpad(n::text, 12, '0'))::uuid, 'c' || n || '@concejo.test', 'authenticated', 'authenticated'
  from generate_series(1, 24) n;
update public.miembros m set user_id = ('80000000-0000-4000-a000-' || right(m.id::text, 12))::uuid;
insert into public.perfiles (user_id, rol, miembro_id) select user_id, 'concejal', id from public.miembros;
insert into public.dispositivos_activos (miembro_id, session_id)
select id, ('90000000-0000-4000-a000-' || right(id::text, 12))::uuid from public.miembros;

create temporary table ctx (k text primary key, v uuid);
grant all on ctx to authenticated, anon;
insert into ctx values ('sesion', '60000000-0000-4000-a000-000000000001');

-- Atajos para actuar como distintos usuarios.
create or replace function pg_temp.como_concejal(n int, sesion_auth uuid default null) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object(
    'sub', '80000000-0000-4000-a000-' || lpad(n::text, 12, '0'),
    'role', 'authenticated',
    'session_id', coalesce(sesion_auth::text, '90000000-0000-4000-a000-' || lpad(n::text, 12, '0')))::text, true);
  select set_config('role', 'authenticated', true);
$$;
create or replace function pg_temp.como_staff(uid text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  select set_config('role', 'authenticated', true);
$$;
create or replace function pg_temp.como_publico() returns void language sql as $$
  select set_config('request.jwt.claims', '{"role":"anon"}', true);
  select set_config('role', 'anon', true);
$$;
create or replace function pg_temp.como_postgres() returns void language sql as $$
  select set_config('role', 'postgres', true);
  select set_config('request.jwt.claims', '', true);
$$;

-- ---------------------------------------------------------------------
-- Asistencia
-- ---------------------------------------------------------------------
select pg_temp.como_concejal(1);
select lives_ok($$ select public.dar_presente('60000000-0000-4000-a000-000000000001') $$, 'un concejal da el presente desde su dispositivo activo');

select pg_temp.como_concejal(2, '99999999-0000-4000-a000-000000000000');
select throws_like($$ select public.dar_presente('60000000-0000-4000-a000-000000000001') $$,
  '%ya no es el activo%', 'un dispositivo reemplazado no puede dar el presente');

select pg_temp.como_concejal(2);
select throws_like($$ select public.marcar_asistencia('60000000-0000-4000-a000-000000000001', '30000000-0000-4000-a000-000000000003', true) $$,
  '%No tenés permiso%', 'un concejal no puede marcar la asistencia de otro');

select pg_temp.como_staff('00000000-0000-4000-a000-000000000003'); -- Secretaría
select lives_ok($$
  select public.marcar_asistencia('60000000-0000-4000-a000-000000000001', ('30000000-0000-4000-a000-' || lpad(n::text, 12, '0'))::uuid, true)
    from generate_series(2, 12) n $$, 'Secretaría marca presentes');

select pg_temp.como_staff('00000000-0000-4000-a000-000000000002'); -- Presidencia
select throws_like($$ select public.abrir_sesion('60000000-0000-4000-a000-000000000001') $$,
  '%No hay quórum%12 presentes%13%', 'con 12 de 24 no se puede abrir la sesión');

select pg_temp.como_staff('00000000-0000-4000-a000-000000000003');
select lives_ok($$ select public.marcar_asistencia('60000000-0000-4000-a000-000000000001', '30000000-0000-4000-a000-000000000013', true) $$,
  'Secretaría completa el quórum justo (13)');

select pg_temp.como_concejal(5);
select throws_like($$ select public.abrir_sesion('60000000-0000-4000-a000-000000000001') $$,
  '%No tenés permiso%', 'un concejal no puede abrir la sesión');

select pg_temp.como_staff('00000000-0000-4000-a000-000000000002');
select lives_ok($$ select public.abrir_sesion('60000000-0000-4000-a000-000000000001') $$, 'Presidencia abre la sesión con quórum justo');

-- ---------------------------------------------------------------------
-- Apertura de votación
-- ---------------------------------------------------------------------
select pg_temp.como_staff('00000000-0000-4000-a000-000000000003');
select throws_like($$ select public.abrir_votacion('60000000-0000-4000-a000-000000000001', 'unica', 'X', '{"tipo":"simple","base":"presentes"}') $$,
  '%No tenés permiso%', 'Secretaría no puede abrir votaciones');

select pg_temp.como_staff('00000000-0000-4000-a000-000000000002');
insert into ctx select 'v1', public.abrir_votacion('60000000-0000-4000-a000-000000000001', 'unica', 'Expediente 1350-I-2026',
  '{"tipo":"simple","base":"presentes"}', (select id from public.od_items where expediente_id = '50000000-0000-4000-a000-000000000003'));
select isnt((select v from ctx where k = 'v1'), null, 'Presidencia abre una votación');
select throws_like($$ select public.abrir_votacion('60000000-0000-4000-a000-000000000001', 'unica', 'Otra', '{"tipo":"simple"}') $$,
  '%Ya hay una votación abierta%', 'no puede haber dos votaciones abiertas');

-- ---------------------------------------------------------------------
-- Voto: solo el propio, solo abierta, secreto hasta el cierre
-- ---------------------------------------------------------------------
select pg_temp.como_concejal(1);
select lives_ok($$ select public.emitir_voto((select v from ctx where k = 'v1'), 'afirmativo') $$, 'el concejal 1 vota afirmativo');
select lives_ok($$ select public.emitir_voto((select v from ctx where k = 'v1'), 'negativo') $$, 'y puede cambiar su voto mientras está abierta');
select is((select opcion::text from public.votos where votacion_id = (select v from ctx where k = 'v1')), 'negativo', 've su propio voto');

select throws_ok($$ insert into public.votos (votacion_id, miembro_id, opcion)
  values ((select v from ctx where k = 'v1'), '30000000-0000-4000-a000-000000000002', 'afirmativo') $$,
  '42501', null, 'RLS: no puede escribir el voto de otro concejal');
select throws_ok($$ update public.votos set miembro_id = '30000000-0000-4000-a000-000000000002' $$,
  '42501', null, 'RLS: no puede transferir su voto a otro');
select throws_like($$ select public.emitir_voto((select v from ctx where k = 'v1'), 'abstencion') $$,
  '%autorización del cuerpo%', 'no puede abstenerse sin autorización');

select pg_temp.como_concejal(14);
select throws_like($$ select public.emitir_voto((select v from ctx where k = 'v1'), 'afirmativo') $$,
  '%estar presente%', 'un concejal ausente no puede votar');

select pg_temp.como_concejal(6);
select throws_like($$ select public.emitir_voto((select v from ctx where k = 'v1'), 'afirmativo') $$,
  '%solo vota para desempatar%', 'quien preside no vota salvo para desempatar');

select pg_temp.como_concejal(2);
select is((select count(*)::int from public.votos), 0, 'un concejal no ve votos ajenos');
select lives_ok($$ select public.emitir_voto((select v from ctx where k = 'v1'), 'afirmativo') $$, 'el concejal 2 vota');

select pg_temp.como_staff('00000000-0000-4000-a000-000000000002');
select is((select count(*)::int from public.votos), 0, 'Presidencia tampoco ve el sentido de los votos');
select is((select count(*)::int from public.votacion_participacion where votacion_id = (select v from ctx where k = 'v1')), 2,
  'pero sí ve quién votó');

select pg_temp.como_publico();
select is((select count(*)::int from public.votos), 0, 'el público no ve votos');
select is((select count(*)::int from public.votos_historial), 0, 'ni el historial de votos mientras está abierta');
select throws_ok($$ insert into public.votos (votacion_id, miembro_id, opcion)
  values ((select v from ctx where k = 'v1'), '30000000-0000-4000-a000-000000000003', 'afirmativo') $$,
  '42501', null, 'el público no puede votar');
select is((select count(*)::int from public.eventos where tipo = 'voto' and datos ? 'compromiso' and not (datos ? 'opcion')), 2,
  'el log público registra cada voto sin revelar el sentido');

-- Votos del resto de los presentes (3..13 menos el 6, que preside).
select pg_temp.como_postgres();
do $$
declare n int;
begin
  for n in select g from generate_series(3, 13) g where g <> 6 loop
    perform pg_temp.como_concejal(n);
    perform public.emitir_voto((select v from ctx where k = 'v1'), case when n <= 9 then 'afirmativo' else 'negativo' end::public.opcion_voto);
  end loop;
  perform pg_temp.como_postgres();
end
$$;

-- ---------------------------------------------------------------------
-- Pérdida de quórum y desconexión
-- ---------------------------------------------------------------------
select pg_temp.como_staff('00000000-0000-4000-a000-000000000003');
select public.marcar_asistencia('60000000-0000-4000-a000-000000000001', '30000000-0000-4000-a000-000000000013', false, 'Se retira del recinto');
select pg_temp.como_concejal(12);
select throws_like($$ select public.emitir_voto((select v from ctx where k = 'v1'), 'afirmativo') $$,
  '%Sin quórum%', 'sin quórum se bloquea la votación');
select pg_temp.como_staff('00000000-0000-4000-a000-000000000002');
select throws_like($$ select public.cerrar_votacion((select v from ctx where k = 'v1')) $$,
  '%Sin quórum no se puede cerrar%', 'sin quórum no se puede cerrar');
select pg_temp.como_publico();
select is((select count(*)::int from public.movimientos where tipo = 'retiro'), 1, 'el retiro queda registrado con hora');
select is((select count(*)::int from public.eventos where tipo = 'quorum_perdido'), 1, 'y el log registra la pérdida de quórum');

select pg_temp.como_staff('00000000-0000-4000-a000-000000000003');
select public.marcar_asistencia('60000000-0000-4000-a000-000000000001', '30000000-0000-4000-a000-000000000013', true);

-- El concejal 9 votó pero perdió la conexión (último latido hace 1 minuto).
select pg_temp.como_postgres();
update public.dispositivos_activos set ultimo_latido = now() - interval '1 minute'
 where miembro_id = '30000000-0000-4000-a000-000000000009';

-- ---------------------------------------------------------------------
-- Cierre
-- ---------------------------------------------------------------------
select pg_temp.como_staff('00000000-0000-4000-a000-000000000002');
select is(public.cerrar_votacion((select v from ctx where k = 'v1')) -> 'votos',
  '{"afirmativo": 6, "negativo": 5, "abstencion": 0}'::jsonb,
  'al cierre: 7 afirmativos menos el desconectado = 6; 4 negativos + el 1 = 5');
select is((select motivo::text from public.votos_nominales where miembro_id = '30000000-0000-4000-a000-000000000009'),
  'sin_conexion', 'el voto del desconectado no se computa');
select is((select motivo::text from public.votos_nominales where miembro_id = '30000000-0000-4000-a000-000000000006'),
  'presidencia', 'Presidencia figura como tal');

select pg_temp.como_concejal(3);
select throws_like($$ select public.emitir_voto((select v from ctx where k = 'v1'), 'negativo') $$,
  '%no está abierta%', 'no se puede votar una vez cerrada');
select throws_ok($$ select public.registrar_resultado((select v from ctx where k = 'v1'), '{"estado":"aprobado"}') $$,
  '42501', null, 'solo el servidor puede registrar el resultado');

select pg_temp.como_publico();
select is((select count(*)::int from public.votos_historial where votacion_id = (select v from ctx where k = 'v1')), 13,
  'cerrada la votación, el historial de votos es público');

-- ---------------------------------------------------------------------
-- Temporizador e inmutabilidad
-- ---------------------------------------------------------------------
select pg_temp.como_staff('00000000-0000-4000-a000-000000000002');
insert into ctx select 'v2', public.abrir_votacion('60000000-0000-4000-a000-000000000001', 'unica', 'Con tiempo', '{"tipo":"simple"}', null, null, null, 30);
select pg_temp.como_postgres();
update public.votaciones set cierra_en = now() - interval '1 second' where id = (select v from ctx where k = 'v2');
select pg_temp.como_concejal(3);
select throws_like($$ select public.emitir_voto((select v from ctx where k = 'v2'), 'afirmativo') $$,
  '%Terminó el tiempo%', 'vencido el temporizador no se puede votar');

select pg_temp.como_postgres();
select throws_ok($$ update public.eventos set descripcion = 'adulterado' where id = 1 $$, '42501', null,
  'el log de eventos no se puede modificar');
select throws_ok($$ delete from public.votos_nominales $$, '42501', null, 'el resultado nominal no se puede borrar');
select is(public.verificar_cadena_eventos(), null, 'la cadena de hashes del log está íntegra');

select * from finish();
rollback;
