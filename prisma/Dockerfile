# Runs the database migrations, then exits. It holds no application code.
FROM node:26.15.1-bookworm-slim@sha256:91800df00693b328158b9ed5ed77eb28d63afdba500fed37789eed57dc17e214
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/*
RUN npm install --global pnpm@12.31.0
COPY prisma/artifact/package.json prisma/artifact/pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --prod --frozen-lockfile
COPY prisma ./prisma
COPY prisma.config.ts ./
USER node
ENTRYPOINT ["node_modules/.bin/prisma", "migrate", "deploy"]
