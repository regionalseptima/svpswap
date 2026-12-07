-- =====================================================================
-- Datos de ejemplo para desarrollo. Nombres, bloques y expedientes son
-- FICTICIOS. No usar en producción (crea usuarios con clave conocida).
-- =====================================================================

-- ---------------------------------------------------------------------
-- Usuarios del personal (clave: concejo2026)
-- ---------------------------------------------------------------------
do $$
declare
  u record;
begin
  for u in
    select * from (values
      ('00000000-0000-4000-a000-000000000001'::uuid, 'admin@concejo.test', 'admin'::public.rol_usuario, 'Administración'),
      ('00000000-0000-4000-a000-000000000002'::uuid, 'presidencia@concejo.test', 'presidencia'::public.rol_usuario, 'Presidencia'),
      ('00000000-0000-4000-a000-000000000003'::uuid, 'secretaria@concejo.test', 'secretaria'::public.rol_usuario, 'Secretaría')
    ) as t(id, email, rol, nombre)
  loop
    insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
                            raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
                            confirmation_token, email_change, email_change_token_new, recovery_token)
    values ('00000000-0000-0000-0000-000000000000', u.id, 'authenticated', 'authenticated', u.email,
            extensions.crypt('concejo2026', extensions.gen_salt('bf')), now(),
            '{"provider":"email","providers":["email"]}', jsonb_build_object('nombre', u.nombre), now(), now(),
            '', '', '', '');
    insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
    values (gen_random_uuid(), u.id, u.id::text, jsonb_build_object('sub', u.id::text, 'email', u.email, 'email_verified', true),
            'email', now(), now(), now());
    insert into public.perfiles (user_id, rol, nombre_visible) values (u.id, u.rol, u.nombre);
  end loop;
end
$$;

update public.cuerpo set nombre = 'Honorable Concejo Deliberante', localidad = 'Municipio de Ejemplo';

-- ---------------------------------------------------------------------
-- Interbloques y bloques
-- ---------------------------------------------------------------------
insert into public.interbloques (id, nombre, color) values
  ('10000000-0000-4000-a000-000000000001', 'Interbloque Encuentro', '#1d4ed8'),
  ('10000000-0000-4000-a000-000000000002', 'Interbloque Federal', '#b45309');

insert into public.bloques (id, nombre, sigla, color, interbloque_id, orden) values
  ('20000000-0000-4000-a000-000000000001', 'Frente Vecinal', 'FV', '#2563eb', '10000000-0000-4000-a000-000000000001', 1),
  ('20000000-0000-4000-a000-000000000002', 'Unión Ciudadana', 'UC', '#0891b2', '10000000-0000-4000-a000-000000000001', 2),
  ('20000000-0000-4000-a000-000000000003', 'Coalición Federal', 'CF', '#d97706', '10000000-0000-4000-a000-000000000002', 3),
  ('20000000-0000-4000-a000-000000000004', 'Movimiento Progresista', 'MP', '#7c3aed', null, 4),
  ('20000000-0000-4000-a000-000000000005', 'Encuentro Local', 'EL', '#16a34a', null, 5);

-- ---------------------------------------------------------------------
-- 24 concejales (7 + 6 + 5 + 4 + 2)
-- ---------------------------------------------------------------------
insert into public.miembros (id, nombre, apellido, bloque_id)
select ('30000000-0000-4000-a000-' || lpad(n::text, 12, '0'))::uuid, nombre, apellido,
       ('20000000-0000-4000-a000-' || lpad(b::text, 12, '0'))::uuid
from (values
  (1,  'Mariana',   'Albornoz',  1),
  (2,  'Julián',    'Bustos',    1),
  (3,  'Carla',     'Cordero',   1),
  (4,  'Diego',     'Echeverría',1),
  (5,  'Lucía',     'Ferreyra',  1),
  (6,  'Martín',    'Galarza',   1),
  (7,  'Paula',     'Iturralde', 1),
  (8,  'Sebastián', 'Juárez',    2),
  (9,  'Valeria',   'Lescano',   2),
  (10, 'Hernán',    'Maidana',   2),
  (11, 'Romina',    'Navarro',   2),
  (12, 'Gustavo',   'Ocampo',    2),
  (13, 'Florencia', 'Paz',       2),
  (14, 'Ricardo',   'Quiroga',   3),
  (15, 'Natalia',   'Rivero',    3),
  (16, 'Federico',  'Salas',     3),
  (17, 'Agustina',  'Toledo',    3),
  (18, 'Pablo',     'Urquiza',   3),
  (19, 'Silvina',   'Vallejos',  4),
  (20, 'Tomás',     'Villalba',  4),
  (21, 'Andrea',    'Zabala',    4),
  (22, 'Ignacio',   'Arce',      4),
  (23, 'Laura',     'Benítez',   5),
  (24, 'Marcos',    'Cáceres',   5)
) as t(n, nombre, apellido, b);

-- ---------------------------------------------------------------------
-- Comisiones
-- ---------------------------------------------------------------------
insert into public.comisiones (id, nombre, sigla) values
  ('40000000-0000-4000-a000-000000000001', 'Legislación, Interpretación y Reglamento', 'LEG'),
  ('40000000-0000-4000-a000-000000000002', 'Hacienda y Presupuesto', 'HAC'),
  ('40000000-0000-4000-a000-000000000003', 'Obras y Planeamiento', 'OBR'),
  ('40000000-0000-4000-a000-000000000004', 'Educación y Cultura', 'EDU'),
  ('40000000-0000-4000-a000-000000000005', 'Ambiente', 'AMB'),
  ('40000000-0000-4000-a000-000000000006', 'Desarrollo Productivo', 'DP');

-- ---------------------------------------------------------------------
-- Expedientes
-- ---------------------------------------------------------------------
insert into public.expedientes (id, numero, caratula, autor, bloque_id, tipo, comision_id, fecha_ingreso) values
  ('50000000-0000-4000-a000-000000000001', '1234-D-2026',
   'Regula el uso del espacio público en veredas por parte de locales gastronómicos',
   'Conc. Mariana Albornoz', '20000000-0000-4000-a000-000000000001', 'ordenanza', '40000000-0000-4000-a000-000000000003', '2026-08-12'),
  ('50000000-0000-4000-a000-000000000002', '1301-D-2026',
   'Solicita al Departamento Ejecutivo informe sobre el estado del alumbrado público en el barrio Puerto',
   'Conc. Ricardo Quiroga', '20000000-0000-4000-a000-000000000003', 'comunicacion', '40000000-0000-4000-a000-000000000003', '2026-09-02'),
  ('50000000-0000-4000-a000-000000000003', '1350-I-2026',
   'Convalida el convenio con la Provincia para obras de desagüe pluvial en la zona norte',
   'Departamento Ejecutivo', null, 'ordenanza', '40000000-0000-4000-a000-000000000002', '2026-09-15'),
  ('50000000-0000-4000-a000-000000000004', '1402-D-2026',
   'Declara de interés del Honorable Concejo el Festival de Cine Independiente local',
   'Conc. Silvina Vallejos', '20000000-0000-4000-a000-000000000004', 'resolucion', '40000000-0000-4000-a000-000000000004', '2026-10-01'),
  ('50000000-0000-4000-a000-000000000005', '1418-D-2026',
   'Convoca a una jornada de Banca Abierta sobre juventudes y empleo',
   'Conc. Sebastián Juárez', '20000000-0000-4000-a000-000000000002', 'decreto', '40000000-0000-4000-a000-000000000001', '2026-10-20'),
  ('50000000-0000-4000-a000-000000000006', '1455-D-2026',
   'Crea el Programa Municipal de Compostaje Domiciliario',
   'Conc. Laura Benítez', '20000000-0000-4000-a000-000000000005', 'ordenanza', '40000000-0000-4000-a000-000000000005', '2026-11-18');

insert into public.despachos (expediente_id, comision_id, tipo, texto, fecha) values
  ('50000000-0000-4000-a000-000000000001', '40000000-0000-4000-a000-000000000003', 'mayoria',
   'Aconseja la aprobación del proyecto con modificaciones en los artículos 2 y 3.', '2026-11-10'),
  ('50000000-0000-4000-a000-000000000001', '40000000-0000-4000-a000-000000000003', 'minoria',
   'Aconseja el rechazo por considerar insuficientes los controles previstos.', '2026-11-10'),
  ('50000000-0000-4000-a000-000000000001', '40000000-0000-4000-a000-000000000001', 'mayoria',
   'Aconseja la aprobación en los términos del despacho de la Comisión de Obras.', '2026-11-24'),
  ('50000000-0000-4000-a000-000000000002', '40000000-0000-4000-a000-000000000003', 'unanime',
   'Aconseja la aprobación.', '2026-11-10'),
  ('50000000-0000-4000-a000-000000000003', '40000000-0000-4000-a000-000000000002', 'mayoria',
   'Aconseja la aprobación del convenio.', '2026-11-17'),
  ('50000000-0000-4000-a000-000000000004', '40000000-0000-4000-a000-000000000004', 'unanime',
   'Aconseja la aprobación.', '2026-11-05'),
  ('50000000-0000-4000-a000-000000000005', '40000000-0000-4000-a000-000000000001', 'mayoria',
   'Aconseja la aprobación.', '2026-11-24');

insert into public.articulos (expediente_id, numero, texto) values
  ('50000000-0000-4000-a000-000000000001', 1, 'Autorízase la ocupación de veredas con mesas y sillas por parte de locales gastronómicos habilitados, conforme a las condiciones de la presente.'),
  ('50000000-0000-4000-a000-000000000001', 2, 'La ocupación no podrá exceder el cincuenta por ciento (50 %) del ancho de la vereda, debiendo garantizarse un paso libre mínimo de un metro con cincuenta centímetros (1,50 m).'),
  ('50000000-0000-4000-a000-000000000001', 3, 'El permiso será anual, intransferible y sujeto al pago del derecho que fije la Ordenanza Impositiva.'),
  ('50000000-0000-4000-a000-000000000001', 4, 'Comuníquese, etc.'),
  ('50000000-0000-4000-a000-000000000006', 1, 'Créase el Programa Municipal de Compostaje Domiciliario en el ámbito del área de Ambiente.'),
  ('50000000-0000-4000-a000-000000000006', 2, 'Comuníquese, etc.');

-- ---------------------------------------------------------------------
-- Sesión de prueba con su padrón y orden del día
-- ---------------------------------------------------------------------
insert into public.sesiones (id, numero, periodo, tipo, titulo, fecha, hora_convocada, publica)
values ('60000000-0000-4000-a000-000000000001', 18, 2026, 'ordinaria', 'Décimo octava Sesión Ordinaria',
        current_date, '10:00', true);

insert into public.sesion_padron (sesion_id, miembro_id, es_presidencia, nombre, apellido, bloque_id, bloque_nombre, bloque_color, orden)
select '60000000-0000-4000-a000-000000000001', m.id, m.apellido = 'Galarza', m.nombre, m.apellido, b.id, b.nombre, b.color,
       row_number() over (order by b.orden, m.apellido)
  from public.miembros m join public.bloques b on b.id = m.bloque_id;
insert into public.asistencia (sesion_id, miembro_id)
select sesion_id, miembro_id from public.sesion_padron where sesion_id = '60000000-0000-4000-a000-000000000001';

insert into public.od_secciones (id, sesion_id, titulo, posicion) values
  ('70000000-0000-4000-a000-000000000001', '60000000-0000-4000-a000-000000000001', 'Comunicaciones oficiales', 1),
  ('70000000-0000-4000-a000-000000000002', '60000000-0000-4000-a000-000000000001', 'Despachos de comisión', 2),
  ('70000000-0000-4000-a000-000000000003', '60000000-0000-4000-a000-000000000001', 'Expedientes sobre tablas', 3);

insert into public.od_items (sesion_id, seccion_id, expediente_id, titulo, posicion, votacion_en_particular, regla) values
  ('60000000-0000-4000-a000-000000000001', '70000000-0000-4000-a000-000000000001', '50000000-0000-4000-a000-000000000003', '', 1, false, null),
  ('60000000-0000-4000-a000-000000000001', '70000000-0000-4000-a000-000000000002', '50000000-0000-4000-a000-000000000001', '', 1, true, null),
  ('60000000-0000-4000-a000-000000000001', '70000000-0000-4000-a000-000000000002', '50000000-0000-4000-a000-000000000002', '', 2, false, null),
  ('60000000-0000-4000-a000-000000000001', '70000000-0000-4000-a000-000000000002', '50000000-0000-4000-a000-000000000004', '', 3, false, null),
  ('60000000-0000-4000-a000-000000000001', '70000000-0000-4000-a000-000000000002', '50000000-0000-4000-a000-000000000005', '', 4, false, null),
  ('60000000-0000-4000-a000-000000000001', '70000000-0000-4000-a000-000000000003', '50000000-0000-4000-a000-000000000006', '', 1, true,
   '{"tipo": "dos_tercios", "base": "presentes"}');

-- ---------------------------------------------------------------------
-- Credenciales de prueba: link /c/demo-concejal-NN y PIN 1000NN
-- (en producción las genera Secretaría con códigos aleatorios)
-- ---------------------------------------------------------------------
insert into public.credenciales (codigo, miembro_id, sesion_id, token_hash, pin_hash, pin_sal, expira_en)
select 'DEMO' || lpad(n::text, 2, '0'),
       ('30000000-0000-4000-a000-' || lpad(n::text, 12, '0'))::uuid,
       '60000000-0000-4000-a000-000000000001',
       encode(extensions.digest('demo-concejal-' || lpad(n::text, 2, '0'), 'sha256'), 'hex'),
       encode(extensions.digest('sal-demo-' || n || ':' || '1000' || lpad(n::text, 2, '0'), 'sha256'), 'hex'),
       'sal-demo-' || n,
       now() + interval '30 days'
  from generate_series(1, 24) n;
