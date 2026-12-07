-- =====================================================================
-- Esquema principal: cuerpo, sesiones, orden del día, votaciones y log.
-- Todas las escrituras con reglas de negocio pasan por funciones RPC
-- (ver 20261207000400_rpc.sql). Las políticas RLS están en ..._rls.sql.
-- =====================================================================

create extension if not exists pgcrypto with schema extensions;

-- ---------------------------------------------------------------------
-- Tipos
-- ---------------------------------------------------------------------
create type public.rol_usuario as enum ('admin', 'presidencia', 'secretaria', 'concejal');
create type public.tipo_miembro as enum ('concejal', 'mayor_contribuyente');
create type public.tipo_sesion as enum ('ordinaria', 'extraordinaria', 'especial', 'asamblea_mayores_contribuyentes');
create type public.estado_sesion as enum ('convocada', 'abierta', 'cuarto_intermedio', 'levantada');
create type public.tipo_expediente as enum ('ordenanza', 'decreto', 'resolucion', 'comunicacion');
create type public.tipo_despacho as enum ('mayoria', 'minoria', 'unanime');
create type public.tipo_mocion as enum (
  'de_orden', 'de_preferencia', 'sobre_tablas', 'vuelta_a_comision',
  'apartamiento_reglamento', 'autorizacion_abstencion', 'reconsideracion', 'otra'
);
create type public.estado_mocion as enum ('propuesta', 'en_votacion', 'aprobada', 'rechazada', 'retirada');
create type public.modalidad_votacion as enum ('general', 'particular', 'mocion', 'unica');
create type public.estado_votacion as enum ('abierta', 'cerrada', 'anulada');
create type public.opcion_voto as enum ('afirmativo', 'negativo', 'abstencion');
create type public.via_voto as enum ('dispositivo', 'presidencia');
create type public.motivo_no_computado as enum ('ausente', 'no_voto', 'sin_conexion', 'presidencia');
create type public.estado_item as enum (
  'pendiente', 'en_tratamiento', 'aprobado', 'rechazado', 'aprobado_en_general',
  'vuelta_a_comision', 'con_preferencia', 'retirado', 'tratado'
);

-- ---------------------------------------------------------------------
-- Cuerpo (una sola fila) y su reglamento
-- ---------------------------------------------------------------------
create table public.cuerpo (
  id smallint primary key default 1 check (id = 1),
  nombre text not null default 'Honorable Concejo Deliberante',
  localidad text not null default '',
  -- Reglamento por defecto para las sesiones nuevas (ver src/lib/reglamento).
  reglamento jsonb not null default '{}'::jsonb,
  actualizado_en timestamptz not null default now()
);
insert into public.cuerpo (id) values (1);

create table public.interbloques (
  id uuid primary key default gen_random_uuid(),
  nombre text not null unique,
  color text not null default '#64748b' check (color ~ '^#[0-9a-fA-F]{6}$'),
  creado_en timestamptz not null default now()
);

create table public.bloques (
  id uuid primary key default gen_random_uuid(),
  nombre text not null unique,
  sigla text,
  color text not null default '#64748b' check (color ~ '^#[0-9a-fA-F]{6}$'),
  interbloque_id uuid references public.interbloques (id) on delete set null,
  orden int not null default 0,
  activo boolean not null default true,
  creado_en timestamptz not null default now()
);

create table public.miembros (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  apellido text not null,
  bloque_id uuid references public.bloques (id) on delete set null,
  tipo public.tipo_miembro not null default 'concejal',
  foto_url text,
  activo boolean not null default true,
  dado_de_baja_en timestamptz,
  user_id uuid unique references auth.users (id) on delete set null,
  creado_en timestamptz not null default now()
);
create index miembros_bloque_idx on public.miembros (bloque_id);

-- Rol de cada usuario autenticado.
create table public.perfiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  rol public.rol_usuario not null,
  nombre_visible text not null default '',
  miembro_id uuid unique references public.miembros (id) on delete cascade,
  creado_en timestamptz not null default now(),
  check ((rol = 'concejal') = (miembro_id is not null) or rol = 'presidencia')
);

create table public.comisiones (
  id uuid primary key default gen_random_uuid(),
  nombre text not null unique,
  sigla text,
  creado_en timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Expedientes
-- ---------------------------------------------------------------------
create table public.expedientes (
  id uuid primary key default gen_random_uuid(),
  numero text not null unique check (numero ~ '^\d{1,5}-[A-Z]{1,3}-\d{4}$'),
  caratula text not null,
  autor text not null default '',
  bloque_id uuid references public.bloques (id) on delete set null,
  tipo public.tipo_expediente not null,
  comision_id uuid references public.comisiones (id) on delete set null,
  fecha_ingreso date not null default current_date,
  creado_en timestamptz not null default now()
);
create index expedientes_busqueda_idx on public.expedientes using gin (to_tsvector('spanish', numero || ' ' || caratula || ' ' || autor));

create table public.despachos (
  id uuid primary key default gen_random_uuid(),
  expediente_id uuid not null references public.expedientes (id) on delete cascade,
  comision_id uuid references public.comisiones (id) on delete set null,
  tipo public.tipo_despacho not null,
  texto text not null default '',
  fecha date not null default current_date,
  creado_en timestamptz not null default now()
);
create index despachos_expediente_idx on public.despachos (expediente_id);

create table public.articulos (
  id uuid primary key default gen_random_uuid(),
  expediente_id uuid not null references public.expedientes (id) on delete cascade,
  numero int not null check (numero > 0),
  texto text not null,
  unique (expediente_id, numero)
);

-- ---------------------------------------------------------------------
-- Sesiones
-- ---------------------------------------------------------------------
create table public.sesiones (
  id uuid primary key default gen_random_uuid(),
  numero int not null check (numero > 0),
  periodo int not null default extract(year from now())::int,
  tipo public.tipo_sesion not null default 'ordinaria',
  titulo text not null default '',
  fecha date not null default current_date,
  hora_convocada time,
  estado public.estado_sesion not null default 'convocada',
  publica boolean not null default true,
  -- Copia del reglamento del cuerpo; se congela al abrir la sesión.
  reglamento jsonb not null default '{}'::jsonb,
  item_actual_id uuid,
  abierta_en timestamptz,
  levantada_en timestamptz,
  creado_en timestamptz not null default now(),
  unique (periodo, tipo, numero)
);

create table public.sesion_padron (
  sesion_id uuid not null references public.sesiones (id) on delete cascade,
  miembro_id uuid not null references public.miembros (id) on delete restrict,
  es_presidencia boolean not null default false,
  -- Copia de los datos del miembro al armar el padrón, para el historial.
  nombre text not null,
  apellido text not null,
  bloque_id uuid,
  bloque_nombre text,
  bloque_color text,
  orden int not null default 0,
  primary key (sesion_id, miembro_id)
);
create unique index sesion_padron_una_presidencia on public.sesion_padron (sesion_id) where es_presidencia;

create table public.asistencia (
  sesion_id uuid not null,
  miembro_id uuid not null,
  presente boolean not null default false,
  origen text not null default 'sistema' check (origen in ('sistema', 'concejal', 'secretaria', 'presidencia')),
  motivo text,
  actualizado_en timestamptz not null default now(),
  actualizado_por uuid,
  primary key (sesion_id, miembro_id),
  foreign key (sesion_id, miembro_id) references public.sesion_padron (sesion_id, miembro_id) on delete cascade
);

create table public.movimientos (
  id bigint generated always as identity primary key,
  sesion_id uuid not null references public.sesiones (id) on delete cascade,
  miembro_id uuid not null references public.miembros (id),
  tipo text not null check (tipo in ('ingreso', 'retiro')),
  hora timestamptz not null default now(),
  origen text not null,
  motivo text
);
create index movimientos_sesion_idx on public.movimientos (sesion_id, hora);

create table public.cuartos_intermedios (
  id uuid primary key default gen_random_uuid(),
  sesion_id uuid not null references public.sesiones (id) on delete cascade,
  inicio timestamptz not null default now(),
  fin timestamptz,
  motivo text not null default ''
);

-- Un dispositivo activo por miembro (el último que ingresó).
create table public.dispositivos_activos (
  miembro_id uuid primary key references public.miembros (id) on delete cascade,
  session_id uuid not null,
  user_agent text,
  conectado_en timestamptz not null default now(),
  ultimo_latido timestamptz not null default now()
);

-- Credenciales de ingreso (QR + PIN o link personal). Solo el servidor las lee.
create table public.credenciales (
  id uuid primary key default gen_random_uuid(),
  codigo text not null unique,          -- va en el QR, identifica la credencial
  miembro_id uuid not null references public.miembros (id) on delete cascade,
  sesion_id uuid references public.sesiones (id) on delete cascade,
  token_hash text not null unique,      -- link personal
  pin_hash text not null,               -- PIN de 6 dígitos (con sal)
  pin_sal text not null,
  intentos int not null default 0,
  expira_en timestamptz not null,
  usada_en timestamptz,
  revocada_en timestamptz,
  creada_por uuid,
  creada_en timestamptz not null default now()
);
create index credenciales_miembro_idx on public.credenciales (miembro_id);

-- ---------------------------------------------------------------------
-- Orden del día
-- ---------------------------------------------------------------------
create table public.od_secciones (
  id uuid primary key default gen_random_uuid(),
  sesion_id uuid not null references public.sesiones (id) on delete cascade,
  titulo text not null,
  posicion int not null default 0
);
create index od_secciones_sesion_idx on public.od_secciones (sesion_id, posicion);

create table public.od_items (
  id uuid primary key default gen_random_uuid(),
  sesion_id uuid not null references public.sesiones (id) on delete cascade,
  seccion_id uuid not null references public.od_secciones (id) on delete cascade,
  expediente_id uuid references public.expedientes (id) on delete restrict,
  titulo text not null default '',
  posicion int not null default 0,
  estado public.estado_item not null default 'pendiente',
  -- Mayoría requerida para este asunto; si es null se usa la del tipo de expediente.
  regla jsonb,
  votacion_en_particular boolean not null default false,
  notas text not null default '',
  check (expediente_id is not null or titulo <> '')
);
create index od_items_sesion_idx on public.od_items (sesion_id, posicion);

alter table public.sesiones
  add constraint sesiones_item_actual_fk foreign key (item_actual_id) references public.od_items (id) on delete set null;

-- ---------------------------------------------------------------------
-- Mociones y votaciones
-- ---------------------------------------------------------------------
create table public.mociones (
  id uuid primary key default gen_random_uuid(),
  sesion_id uuid not null references public.sesiones (id) on delete cascade,
  item_id uuid references public.od_items (id) on delete set null,
  tipo public.tipo_mocion not null,
  descripcion text not null default '',
  proponente_id uuid references public.miembros (id),
  -- Para "autorizacion_abstencion": quién pide abstenerse.
  beneficiario_id uuid references public.miembros (id),
  regla jsonb not null,
  estado public.estado_mocion not null default 'propuesta',
  creada_en timestamptz not null default now()
);

create table public.votaciones (
  id uuid primary key default gen_random_uuid(),
  sesion_id uuid not null references public.sesiones (id) on delete cascade,
  numero int not null,
  item_id uuid references public.od_items (id) on delete set null,
  mocion_id uuid references public.mociones (id) on delete set null,
  articulo_id uuid references public.articulos (id) on delete set null,
  modalidad public.modalidad_votacion not null,
  titulo text not null,
  regla jsonb not null,
  estado public.estado_votacion not null default 'abierta',
  abierta_en timestamptz not null default now(),
  cierra_en timestamptz,
  cerrada_en timestamptz,
  -- Fotos tomadas al cierre para que el cálculo sea reproducible.
  total_cuerpo int,
  presentes int,
  presidencia_presente boolean,
  desempate public.opcion_voto check (desempate is distinct from 'abstencion'),
  resultado jsonb,
  abierta_por uuid,
  cerrada_por uuid,
  unique (sesion_id, numero)
);
create unique index votaciones_una_abierta on public.votaciones (sesion_id) where estado = 'abierta';

-- Voto vigente de cada miembro (modificable mientras la votación está abierta).
-- Nadie puede leer votos ajenos: ni la pantalla pública ni Presidencia.
create table public.votos (
  votacion_id uuid not null references public.votaciones (id) on delete cascade,
  miembro_id uuid not null references public.miembros (id),
  opcion public.opcion_voto not null,
  via public.via_voto not null default 'dispositivo',
  emitido_en timestamptz not null default now(),
  primary key (votacion_id, miembro_id)
);

-- Cada voto emitido o cambiado. Inmutable; se puede leer recién al cierre.
create table public.votos_historial (
  id bigint generated always as identity primary key,
  votacion_id uuid not null references public.votaciones (id) on delete cascade,
  miembro_id uuid not null references public.miembros (id),
  opcion public.opcion_voto not null,
  via public.via_voto not null,
  emitido_en timestamptz not null default clock_timestamp()
);

-- "Votó / no votó" en vivo, sin revelar el sentido.
create table public.votacion_participacion (
  votacion_id uuid not null references public.votaciones (id) on delete cascade,
  miembro_id uuid not null references public.miembros (id),
  voto_en timestamptz not null default now(),
  primary key (votacion_id, miembro_id)
);

-- Resultado nominal, fijado al cierre. Inmutable.
create table public.votos_nominales (
  votacion_id uuid not null references public.votaciones (id) on delete cascade,
  miembro_id uuid not null references public.miembros (id),
  opcion public.opcion_voto,
  computado boolean not null,
  motivo public.motivo_no_computado,
  es_presidencia boolean not null default false,
  nombre text not null,
  apellido text not null,
  bloque_nombre text,
  bloque_color text,
  primary key (votacion_id, miembro_id)
);

create table public.autorizaciones_abstencion (
  id uuid primary key default gen_random_uuid(),
  sesion_id uuid not null references public.sesiones (id) on delete cascade,
  miembro_id uuid not null references public.miembros (id),
  item_id uuid references public.od_items (id) on delete cascade,
  votacion_id uuid references public.votaciones (id) on delete cascade,
  mocion_id uuid references public.mociones (id),
  creada_en timestamptz not null default now(),
  check (item_id is not null or votacion_id is not null)
);

-- ---------------------------------------------------------------------
-- Log de eventos (append-only con cadena de hashes)
-- ---------------------------------------------------------------------
create table public.eventos (
  id bigint generated always as identity primary key,
  sesion_id uuid references public.sesiones (id) on delete restrict,
  -- 'sesion' = visible al público si la sesión es pública; 'administrativo' = solo staff.
  categoria text not null default 'sesion' check (categoria in ('sesion', 'administrativo')),
  tipo text not null,
  descripcion text not null default '',
  datos jsonb not null default '{}'::jsonb,
  actor_user_id uuid,
  actor_miembro_id uuid,
  ocurrido_en timestamptz not null default clock_timestamp(),
  hash_anterior text not null default '',
  hash text not null default ''
);
create index eventos_sesion_idx on public.eventos (sesion_id, id);
