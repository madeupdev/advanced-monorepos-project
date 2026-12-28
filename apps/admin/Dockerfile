FROM node:26.15.1-bookworm-slim@sha256:91800df00693b328158b9ed5ed77eb28d63afdba500fed37789eed57dc17e214 AS build
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/*
RUN npm install --global pnpm@12.31.0
# Nx and Prisma read the database addresses while building. Nothing connects to them.
ENV NX_DAEMON=false NX_NO_CLOUD=true NEXT_TELEMETRY_DISABLED=1 \
  DATABASE_URL=postgresql://build:build@127.0.0.1:5432/build \
  TEST_DATABASE_URL=postgresql://build:build@127.0.0.1:5432/build_test

# Download from the lockfile first, so a source change reuses this layer.
COPY pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm fetch
COPY . .
RUN pnpm install --offline --frozen-lockfile

# Vite puts the API address in the browser files, so it's set at build time.
ARG API_ORIGIN=http://127.0.0.1:3333
ARG API_PORT=3333
RUN API_URL=$API_ORIGIN VITE_API_URL=$API_ORIGIN pnpm exec nx run @madeup-video/admin:build

FROM nginx:1.28-alpine@sha256:a8b39bd9cf0f83869a2162827a0caf6137ddf759d50a171451b335cecc87d236
COPY --from=build /app/dist/apps/admin /usr/share/nginx/html
COPY apps/admin/nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 8080
