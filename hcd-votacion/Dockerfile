# Imagen de producción de la aplicación (Next.js en modo standalone).
# Las variables NEXT_PUBLIC_* se incrustan en el código del navegador durante
# el build: se pasan como build args (ver docker-compose.yml).

FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

FROM node:22-alpine AS build
WORKDIR /app
ARG NEXT_PUBLIC_SUPABASE_URL
ARG NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
ARG NEXT_PUBLIC_SITIO_URL
ENV NEXT_PUBLIC_SUPABASE_URL=$NEXT_PUBLIC_SUPABASE_URL \
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=$NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY \
    NEXT_PUBLIC_SITIO_URL=$NEXT_PUBLIC_SITIO_URL \
    NEXT_TELEMETRY_DISABLED=1
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0
RUN addgroup -S app && adduser -S app -G app
COPY --from=build --chown=app:app /app/.next/standalone ./
COPY --from=build --chown=app:app /app/.next/static ./.next/static
COPY --from=build --chown=app:app /app/public ./public
# Scripts de administración (crear el primer usuario, etc.).
COPY --from=build --chown=app:app /app/scripts ./scripts
# El cliente de Supabase para esos scripts (la app ya lo tiene empaquetado).
COPY --from=deps --chown=app:app /app/node_modules/@supabase/supabase-js ./node_modules/@supabase/supabase-js
COPY --from=deps --chown=app:app /app/node_modules/@supabase/auth-js ./node_modules/@supabase/auth-js
COPY --from=deps --chown=app:app /app/node_modules/@supabase/functions-js ./node_modules/@supabase/functions-js
COPY --from=deps --chown=app:app /app/node_modules/@supabase/postgrest-js ./node_modules/@supabase/postgrest-js
COPY --from=deps --chown=app:app /app/node_modules/@supabase/realtime-js ./node_modules/@supabase/realtime-js
COPY --from=deps --chown=app:app /app/node_modules/@supabase/storage-js ./node_modules/@supabase/storage-js
COPY --from=deps --chown=app:app /app/node_modules/@supabase/phoenix ./node_modules/@supabase/phoenix
COPY --from=deps --chown=app:app /app/node_modules/tslib ./node_modules/tslib
COPY --from=deps --chown=app:app /app/node_modules/iceberg-js ./node_modules/iceberg-js
USER app
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s CMD wget -qO- http://127.0.0.1:3000/api/salud || exit 1
CMD ["node", "server.js"]
