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
RUN pnpm exec nx run @madeup-video/api:prune
RUN cd apps/api/dist && pnpm install --prod --frozen-lockfile --ignore-workspace

FROM node:26.15.1-bookworm-slim@sha256:91800df00693b328158b9ed5ed77eb28d63afdba500fed37789eed57dc17e214
WORKDIR /app
ENV NODE_ENV=production API_HOST=0.0.0.0
COPY --from=build --chown=node:node /app/apps/api/dist ./
USER node
EXPOSE 3333
CMD ["node", "main.js"]
