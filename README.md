# Made Up Video

The project for the **Advanced Monorepos** course. Made Up Video is a fictional
shop that rents out films on tape.

At this point it's one Next.js application. You can browse
six films, rent a copy as Jamie Vega, see your rentals, and return a copy.

The `main` branch is the finished project. Every lecture also has a starting
point, which is a Git tag such as `a09-start`. If you're taking the course, start
with the setup guide in lecture A02.

## Required tools

- Node.js `26.15.1`
- pnpm `12.31.0`
- A developer-provided PostgreSQL database

Install Node.js from the [official Node.js download page](https://nodejs.org/en/download)
or with a version manager of your choice. Install the exact pnpm release without
relying on bundled Corepack:

```sh
npm install --global pnpm@12.31.0
```

Confirm the active versions:

```sh
node --version
pnpm --version
```

The output must be `v26.15.1` and `12.31.0`. Repository-level pnpm enforcement
lives in `pnpm-workspace.yaml`.

If you use asdf or mise, `.tool-versions` declares both versions, so you can
skip the steps above. With mise, update it first (`mise self-update`, or your
package manager), because old releases can't find pnpm 12. Then run
`mise install` in this folder. With asdf, add the `nodejs` and `pnpm` plugins
once, then run `asdf install`. Neither tool is required.

## Local setup

Install the committed dependencies:

```sh
pnpm install --frozen-lockfile
```

Copy the example environment file:

```sh
cp .env.example .env
```

Create the `madeup_video` database in your own PostgreSQL service and update
`DATABASE_URL` in `.env` if its host, port, database name, or credentials differ
from the example.

Generate the Prisma client, apply the migration, and load the deterministic
fixtures:

```sh
pnpm db:generate
pnpm db:migrate
pnpm db:seed
```

The seed resets rental data and creates six titles with fifteen physical copies.

Start the storefront:

```sh
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

## Verification commands

Create a separate test database named `madeup_video_test`, copy
`.env.test.example` to `.env.test`, and adjust its connection details if
required. The test harness rejects missing, malformed, non-test, and normal
development-database URLs before it can reset data.

Install the one browser used by the end-to-end test:

```sh
pnpm exec playwright install chromium
```

```sh
pnpm lint
pnpm typecheck
pnpm test:unit
pnpm test:integration
pnpm test:e2e
pnpm test:all
pnpm build
```

Unit and integration tests are separate Vitest projects. Database-backed
integration files run sequentially against the dedicated test database. The
single Playwright journey starts its own Next.js server on port `3100`, uses one
Chromium worker with no retries, and resets the same test fixtures before it
runs.

The Prisma client under `generated/prisma/`, local environment files, framework
output, Playwright failure artifacts, and installed dependencies are ignored.

## Continuous integration

CI runs frozen installation, lint, type-checking, unit
tests, API integration tests, a production build, and the Chromium end-to-end
journey as separate visible steps. It uses a PostgreSQL 17 service in GitHub
Actions rather than introducing local Docker Compose before that course lesson,
and it keeps the `madeup_video` development/build database separate from the
guarded `madeup_video_test` test database.

When Playwright fails, its screenshots and traces are available from the
workflow run as the short-lived `playwright-failure-evidence` artifact. This is
deliberately the pre-Nx baseline; affected execution, Nx caching, and
dependency-aware CI arrive in later lessons.

## Environment checkpoint boundary

PostgreSQL is developer-provided at this checkpoint. A reproducible Compose
workflow is intentionally introduced in a later course lesson; this repository
does not include `compose.yaml` yet.

## Toolchain decision

See [ADR 0001](docs/decisions/0001-toolchain-versions.md) for the selected
versions, compatibility analysis, and official sources.
