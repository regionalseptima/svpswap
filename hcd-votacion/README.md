# Votación electrónica — Concejo Deliberante

Sistema de votación electrónica para un Concejo Deliberante municipal argentino:
sesiones con quórum en vivo, votación nominal desde el celular de cada concejal,
consola de Presidencia, pantalla del recinto, portal público, actas en PDF y
exportaciones. Toma como referencia la práctica legislativa (por ejemplo, el
HCD de General Pueyrredon), pero **no presupone ningún reglamento interno**:
todo lo que varía entre Concejos es configurable (ver
[Reglamento configurable](#reglamento-configurable)).

Stack: Next.js 16 (App Router) + TypeScript + Tailwind CSS 4 + Supabase
(Postgres, Auth, Realtime, Storage).

---

## Índice

1. [Qué hace cada rol](#qué-hace-cada-rol)
2. [Instalación local](#instalación-local)
3. [Variables de entorno](#variables-de-entorno)
4. [Reglamento configurable](#reglamento-configurable)
5. [Seguridad y garantías](#seguridad-y-garantías)
6. [Despliegue en un VPS con Docker](#despliegue-en-un-vps-con-docker)
7. [Despliegue en Vercel](#despliegue-en-vercel)
8. [Pruebas](#pruebas)
9. [Estructura del código](#estructura-del-código)

---

## Qué hace cada rol

| Rol | Dónde | Qué puede hacer |
| --- | --- | --- |
| **Presidencia** | `/presidencia` (escritorio) | Abre y levanta la sesión, pasa a cuarto intermedio, pone asuntos en tratamiento, registra mociones, abre y cierra votaciones (con temporizador opcional), anula, autoriza abstenciones, vota si el reglamento lo prevé y desempata. |
| **Secretaría** | `/secretaria` (escritorio) | Carga concejales, bloques e interbloques, comisiones y expedientes (con despachos y articulado), arma sesiones y su orden del día (secciones reordenables, arrastrar y soltar), fija el padrón, toma y corrige la asistencia, genera credenciales y el acta. |
| **Concejal** | `/concejal` (celular) | Ingresa con QR + PIN o link personal, da el presente y vota. Puede cambiar el voto hasta el cierre. |
| **Pantalla del recinto** | `/pantalla/<sesión>` | Solo lectura, 16:9, para proyector o TV. |
| **Portal público** | `/portal` | Cualquier persona: sesiones en vivo, historial, expedientes, cómo votó cada concejal, actas y exportaciones. |
| **Administración** | todo lo anterior | Rol `admin`: accede a los paneles de Presidencia y Secretaría. |

### Ingreso de concejales

1. Secretaría abre la sesión → pestaña **Credenciales** → *Generar credenciales*.
   Cada concejal recibe una tarjeta con **QR + código + PIN de 6 dígitos** y un
   **link personal**. Se muestran una sola vez (en la base se guardan solo hashes).
2. El concejal escanea el QR (abre `/ingresar?codigo=…`) y escribe el PIN, o abre su link `/c/<token>` y toca *Ingresar*.
3. Las credenciales son de **un solo uso**, vencen a las horas configuradas y el PIN se bloquea tras 5 intentos fallidos.
4. **Un dispositivo activo por concejal**: al ingresar desde otro dispositivo, el anterior queda desconectado al instante (se revoca su sesión y ya no puede votar ni dar el presente).

---

## Instalación local

Requisitos: Node.js 22+, Docker (para Supabase local) y la CLI de Supabase (`npx supabase`).

```bash
npm install
```

```bash
npx supabase start
```

`supabase start` muestra la URL de la API y las claves. Creá `.env.local` (ver
[Variables de entorno](#variables-de-entorno)) con esos valores y después:

```bash
npx supabase db reset
```

```bash
npm run dev
```

`db reset` aplica las migraciones y carga `supabase/seed.sql`: **24 concejales en
5 bloques**, 6 comisiones, 6 expedientes y una sesión ordinaria convocada para
hoy con su orden del día.

### Usuarios de prueba (solo para desarrollo)

| Usuario | Contraseña | Rol |
| --- | --- | --- |
| `admin@concejo.test` | `concejo2026` | Administración |
| `presidencia@concejo.test` | `concejo2026` | Presidencia |
| `secretaria@concejo.test` | `concejo2026` | Secretaría |

Concejales: código `DEMO01` … `DEMO24` con PIN `100001` … `100024`, o el link
`http://localhost:3000/c/demo-concejal-01` (… `24`). Cada una sirve una vez: para
volver a usarlas, `npx supabase db reset`.

### Simular el recinto

Para probar con muchos concejales a la vez (o hacer una demostración), el
simulador conecta concejales virtuales que dan el presente, mantienen la
conexión y votan al azar cada vez que Presidencia abre una votación:

```bash
node --env-file=.env.local scripts/simular-recinto.mjs --presentes 18 --excluir 30000000-0000-4000-a000-000000000001
```

`--excluir` deja fuera a quien vayas a usar desde tu propio celular. Solo funciona contra una base local.

---

## Variables de entorno

| Variable | Dónde se usa | Descripción |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | navegador y servidor | URL de la API de Supabase. |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | navegador y servidor | Clave pública (`sb_publishable_…`, o la `anon key` en instalaciones autoalojadas). Todo lo que hace pasa por las políticas RLS. |
| `SUPABASE_SECRET_KEY` | **solo servidor** | Clave secreta (`sb_secret_…` o `service_role`). Se usa para canjear credenciales, crear cuentas de concejales y registrar resultados. **Nunca** la expongas con el prefijo `NEXT_PUBLIC_`. |
| `NEXT_PUBLIC_SITIO_URL` | QR y links | URL pública de la aplicación (por ejemplo `https://votacion.concejo.gob.ar`). Los QR y links personales apuntan acá. |

Plantilla: [`.env.example`](.env.example). Para producción con Docker:
[`deploy/produccion.env.example`](deploy/produccion.env.example).

---

## Reglamento configurable

Los reglamentos internos de los Concejos difieren en puntos clave. El sistema
**no elige por vos**: Secretaría los fija en **Reglamento** (`/secretaria/reglamento`).
Los valores por defecto son solo un punto de partida y hay que revisarlos
contra el reglamento interno vigente antes de la primera sesión.

Al **abrir una sesión, su reglamento queda congelado** (copia en la sesión):
cambiarlo después no altera sesiones en curso ni resultados ya registrados.

### Quórum

| Opción | Efecto |
| --- | --- |
| `mayoria_absoluta` (por defecto) | Más de la mitad del padrón de la sesión: ⌊n/2⌋ + 1. Con 24 miembros, 13. |
| `fraccion` (numerador/denominador) | ⌈n × numerador / denominador⌉. Por ejemplo, 2/3 para sesiones especiales que lo exijan. |
| `presidencia.cuentaParaQuorum` | Si quien preside cuenta para el quórum y para la base de “presentes”. |

Si se pierde el quórum, la votación queda bloqueada (no se puede abrir, emitir
ni cerrar) hasta que se recupere; Presidencia puede anularla. Las pérdidas y
recuperaciones de quórum quedan en el registro de eventos.

### Mayorías

Cada votación lleva su regla. Las disponibles son **simple**, **absoluta**,
**dos tercios** y **tres cuartos**; las tres calificadas pueden calcularse
**sobre los presentes** o **sobre el total del cuerpo**.

- **Simple**: más afirmativos que negativos.
- **Calificadas**: afirmativos ≥ ⌈base × fracción⌉ (absoluta: ⌊base/2⌋ + 1).

La regla por defecto sale de `mayoriasPorDefecto` según el **tipo de expediente**
(ordenanza, decreto, resolución, comunicación) o el **tipo de moción**. Por
defecto: sobre tablas y reconsideración, 2/3 de presentes; apartamiento del
reglamento, 3/4 de presentes; el resto, simple. Secretaría puede fijar otra en
cada ítem del orden del día, y Presidencia puede cambiarla al abrir la votación
si el cuerpo así lo resolvió. El resultado siempre trae el detalle, por ejemplo:

> Mayoría de dos tercios de los presentes (22): se requerían 15 votos afirmativos, se obtuvieron 18. APROBADO.

### Presidencia

| Opción | Valores |
| --- | --- |
| `presidencia.voto` | `solo_desempate` (por defecto): no vota salvo empate. `siempre`: vota como cualquier miembro (desde la consola). |
| `presidencia.empateConVotoSiempre` | Si vota siempre y hay empate: `doble_voto` (desempata) o `rechazado`. |

### Abstención

| Opción | Valores |
| --- | --- |
| `abstencion.modo` | `no_permitida`, `requiere_autorizacion` (por defecto: el cuerpo la autoriza por moción, o Presidencia la registra si ya se resolvió) o `libre`. |
| `abstencion.enBasePresentes` | Cómo pesan las abstenciones en mayorías sobre presentes: `cuenta_como_presente` (integran la base) o `se_descuenta` (se restan). |

### Publicidad y conexión

| Opción | Valores |
| --- | --- |
| `tableroPublico` | `al_cierre` (por defecto): mientras la votación está abierta, la pantalla y el portal muestran **solo quién votó**; el sentido se publica al cerrar. `en_vivo`: se ve cada voto en tiempo real. |
| `votoSinConexion` | `no_cuenta` (por defecto): si el dispositivo del concejal está sin conexión al cierre, su voto no se computa y figura “sin conexión”. `cuenta`: se computa el último voto emitido. |
| `segundosSinConexion` | Segundos sin latido (cada celular late cada 10 s) para considerar un dispositivo desconectado. Por defecto 25. |

### Tipos de sesión y votaciones

- Tipos: ordinaria, extraordinaria, especial y **Asamblea de Concejales y Mayores Contribuyentes** (los mayores contribuyentes se cargan como miembros de tipo “mayor contribuyente” y se suman al padrón de esa sesión).
- Votación **en general** y **en particular por artículo** (se habilita marcando “Votación en general y en particular” en el ítem; los artículos se votan después de aprobar en general), **votación única** y **votación de mociones**.
- Mociones: de orden, de preferencia, sobre tablas, vuelta a comisión, apartamiento del reglamento, autorización para abstenerse, reconsideración y otra. Al aprobarse, las que tienen efecto lo aplican solas (por ejemplo, vuelta a comisión cambia el estado del asunto).

---

## Seguridad y garantías

- **Reglas en la base de datos.** Toda escritura pasa por políticas RLS o por funciones `SECURITY DEFINER` que verifican el rol. Un concejal solo puede escribir **su propio voto**, **mientras la votación está abierta**, **desde su dispositivo activo**, **estando presente** y **con quórum**; la política RLS de `votos` lo vuelve a validar aunque se llame a la API directamente.
- **Secreto hasta el cierre.** Mientras la votación está abierta nadie (ni Presidencia) puede leer el sentido de los votos ajenos: solo la tabla de participación (quién votó). Al cerrar se toma una foto inmutable (`votos_nominales`).
- **Registro inmutable con cadena de hashes.** Cada evento (presente, ingreso/retiro, apertura, cada voto, cambio de voto, cierre, resultado…) se guarda en `eventos` con marca de tiempo del servidor y el hash SHA-256 del evento anterior. `UPDATE`/`DELETE` están bloqueados por triggers y permisos. Los eventos de voto guardan un **compromiso** (hash) en lugar del sentido, verificable contra el historial después del cierre. `verificar_cadena_eventos()` recorre la cadena; el acta incluye el hash final.
- **Resultado calculado con lógica probada.** El cálculo de quórum y mayorías está en `src/lib/reglamento` (con pruebas unitarias) y lo ejecuta el servidor; solo la clave secreta puede registrar el resultado.
- **Tiempo real robusto.** Cada pantalla se suscribe a los cambios y, ante cualquier evento, reconexión, vuelta de la pestaña o cada 30 s, vuelve a pedir el estado completo: nunca queda desfasada aunque se pierdan mensajes. La hora se sincroniza con el servidor (temporizadores consistentes en todos los dispositivos).

---

## Despliegue en un VPS con Docker

El repositorio incluye `Dockerfile` (Next.js standalone), `docker-compose.yml`
(aplicación + **Caddy** con HTTPS automático) y `deploy/`.

### 1. La base de datos: Supabase

Elegí una:

- **Supabase Cloud** (lo más simple): creá un proyecto y anotá URL, clave publicable, clave secreta y la cadena de conexión de Postgres.
- **Supabase autoalojado en el mismo VPS**: seguí la guía oficial *Self-Hosting with Docker* de Supabase (`git clone --depth 1 https://github.com/supabase/supabase` y usá la carpeta `docker/`). Cambiá **todas** las claves y contraseñas de su `.env` (`POSTGRES_PASSWORD`, `JWT_SECRET`, `ANON_KEY`, `SERVICE_ROLE_KEY`, `DASHBOARD_PASSWORD`…). Usá `ANON_KEY` como clave publicable y `SERVICE_ROLE_KEY` como secreta. En su `.env`, poné `DISABLE_SIGNUP=true` (las cuentas las crea el servidor). Para publicar su API con HTTPS, descomentá el bloque `DOMINIO_SUPABASE` en `deploy/Caddyfile` y conectá la red: `docker network connect hcd-votacion_web supabase-kong`.

En ambos casos:

- **Deshabilitá el registro público de usuarios** (Auth → *Allow new users to sign up* desactivado). Las cuentas las crea el sistema.
- El Realtime debe estar activo (lo está por defecto); las migraciones agregan las tablas a la publicación.

### 2. Migraciones

Desde tu computadora o el VPS (requiere Node.js):

```bash
DB_URL='postgresql://postgres:CLAVE@HOST:5432/postgres' deploy/migrar.sh
```

Aplica `supabase/migrations`. **No cargues `supabase/seed.sql` en producción**: tiene usuarios con contraseña conocida.

### 3. La aplicación

En el VPS (con Docker y Docker Compose), con el DNS del dominio apuntando a su IP:

```bash
git clone <este repositorio> && cd hcd-votacion
```

```bash
cp deploy/produccion.env.example .env.produccion
```

Completá `.env.produccion` y levantá todo:

```bash
docker compose --env-file .env.produccion up -d --build
```

Caddy obtiene el certificado HTTPS solo (puertos 80 y 443 abiertos). Las
variables `NEXT_PUBLIC_*` se incrustan en el build: si las cambiás, volvé a
correr el comando con `--build`.

### 4. Primer usuario

```bash
docker compose --env-file .env.produccion exec app node scripts/crear-admin.mjs admin@tu-concejo.gob.ar admin "Administración"
```

Pide la contraseña por la terminal. Repetilo con los roles `presidencia` y
`secretaria`. Después, desde Secretaría: reglamento, bloques, concejales,
comisiones, expedientes y la primera sesión.

### Actualizar

```bash
git pull && deploy/migrar.sh && docker compose --env-file .env.produccion up -d --build
```

(Con `DB_URL` definida para `migrar.sh`.) Healthcheck: `GET /api/salud`.

### Recomendaciones para el día de sesión

- Wi-Fi del recinto con buena cobertura; los celulares avisan “Sin conexión” y, con `votoSinConexion = no_cuenta`, el voto de un dispositivo caído al cierre no se computa.
- Backups de Postgres (Supabase Cloud los hace; en autoalojado, `pg_dump` programado).
- Pantalla del recinto: abrí `/pantalla/<id>` en el navegador del proyector en pantalla completa (F11).

---

## Despliegue en Vercel

1. Importá el repositorio en Vercel (carpeta raíz `hcd-votacion` si está dentro de otro repo).
2. Cargá las cuatro variables de entorno (la secreta sin `NEXT_PUBLIC_`).
3. Aplicá las migraciones con `deploy/migrar.sh` y creá el primer usuario con `node --env-file=<archivo> scripts/crear-admin.mjs …` desde tu computadora.

`output: "standalone"` en `next.config.ts` no molesta en Vercel.

---

## Pruebas

```bash
npm test
```

Pruebas unitarias de quórum y mayorías (`src/lib/reglamento/calculo.test.ts`): bases sobre presentes y total, abstenciones, empates, desempate, voto de Presidencia, fracciones.

```bash
npm run test:db
```

Pruebas pgTAP de seguridad (`supabase/tests`): que un concejal no pueda votar por otro, fuera de término, sin estar presente, sin quórum ni desde un dispositivo reemplazado; que nadie lea votos ajenos antes del cierre; inmutabilidad del registro y de la cadena de hashes.

---

## Estructura del código

```
src/
  app/
    concejal/          App del celular (presente, voto)
    presidencia/       Consola de Presidencia + acciones de servidor (cierre y resultado)
    secretaria/        Panel de Secretaría (cuerpo, expedientes, sesiones, reglamento)
    pantalla/[id]/     Pantalla del recinto
    portal/            Portal público
    api/acta/[id]      Acta en PDF
    api/exportar/[id]  Excel (?formato=xlsx) y CSV (?formato=csv)
    ingresar/, c/[token]  Ingreso con QR + PIN o link personal
  lib/
    reglamento/        Reglas de quórum y mayorías (puras y probadas)
    envivo/            Estado en vivo de una sesión (Realtime + resincronización)
    actas/             Datos y plantilla del acta
    auth/              Credenciales de un solo uso
supabase/
  migrations/          Esquema, funciones, RPC, RLS, Realtime
  seed.sql             Datos de demostración (NO para producción)
  tests/               Pruebas pgTAP
scripts/               simular-recinto.mjs (demo), crear-admin.mjs (producción)
deploy/                Caddyfile, plantilla de entorno y migrar.sh
```
