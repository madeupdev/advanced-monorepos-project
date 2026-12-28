# Made Up Video

The project for the **Advanced Monorepos** course. Made Up Video is a fictional
shop that rents out films on tape.

At this point it has a Next.js shop in `apps/storefront`, a staff app in
`apps/admin`, and a NestJS API in `apps/api` that they both use. You can browse
six films, rent a copy as Jamie Vega, see your rentals, and return a copy.

The `main` branch is the finished project. Every lecture also has a starting
point, which is a Git tag such as `a09-start`. If you're taking the course, start
with the setup guide in lecture A02.

## Required tools

- Node.js `26.15.1`
- pnpm `12.31.0`
- Docker with Docker Compose v2 or later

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

Confirm that Docker is running:

```sh
docker version
```

Then confirm either supported Compose form. Use the plugin form when it is
available:

```sh
docker compose version
```

If that command is unavailable, use the standalone form:

```sh
docker-compose version
```

Repository-owned database commands detect either form. Docker installation and
administration are outside this project's scope.

## Local ownership boundary

Docker Compose owns one external-infrastructure process: PostgreSQL 17. The
storefront, API, Prisma commands, tests, and seed process remain
repository-owned Node.js processes. PostgreSQL therefore starts and stops
independently from `pnpm dev`; restarting either application does not recreate
the database.

Compose creates one named data volume, `madeup-video_postgres-data`. The
credentials in `compose.yaml` and the committed environment examples are
non-secret local-development values. Do not reuse them for a deployed
environment.

Repository commands pin the absolute committed `compose.yaml`, project
directory, and validated `madeup-video` project identity. Compose variables in
`.env` or the process environment, plus automatic override files, cannot
redirect those commands. Controlled isolated verification can select a
namespaced identity through `COURSE_COMPOSE_PROJECT_NAME`; `POSTGRES_PORT`
remains the supported local override.

## Local setup

From a clean checkout, run the complete setup:

```sh
pnpm run setup
```

Setup validates Node, pnpm, Docker, the Docker daemon, Compose, and the local
database URLs. It preserves existing `.env` and `.env.test` files, copies the
committed examples only when either file is absent, installs the frozen
dependency graph, starts PostgreSQL, and waits for it to become healthy. It
then ensures that both `madeup_video` and `madeup_video_test` exist and
generates the Prisma client. It applies committed migrations to the development
database and loads its deterministic fixtures.

Setup is idempotent and does not start the persistent application development
processes. Start the full local workflow:

```sh
pnpm dev
```

`pnpm dev` starts the API, storefront, and admin applications together. Open
the storefront at [http://localhost:3000](http://localhost:3000), use the API
at `http://localhost:3333`, and open the admin application at
`http://127.0.0.1:3200`.

Use a focused workflow when only part of the application needs to run:

```sh
pnpm dev:api
pnpm dev:storefront
pnpm dev:admin
pnpm dev:full
```

`dev:api` starts only the API. `dev:storefront` starts the API and storefront,
`dev:admin` starts the API and admin application, and `dev:full` is the same
full API, storefront, and admin workflow as `pnpm dev`.

The deterministic seed contains six titles, fifteen physical copies, and no
rentals.

## Moving between lectures

Each lecture has a starting point. To move this project to one, stop `pnpm dev`
and run:

```sh
pnpm run lecture a09
```

The command:

- saves your changes with `git stash`, including new files;
- puts any commits you made without a branch on a new branch;
- deletes build files, such as `node_modules` and `dist`;
- switches to the code for that lecture;
- runs setup, which resets the sample data and clears your rentals.

It keeps `.env` and `.env.test`. To see your saved changes, run
`git stash list`. Run `pnpm run lecture` on its own to list the lectures.

## Focused database commands

Use the narrowest command that matches the job:

```sh
pnpm run db:check
pnpm run db:config
pnpm run db:start
pnpm run db:status
pnpm run db:logs
pnpm run db:stop
pnpm run db:migrate
pnpm run db:seed
```

`db:check` reports both course databases and deterministic seed counts without
requiring a Compose command form. `db:config` validates and displays the pinned
PostgreSQL-only Compose configuration through whichever Compose form is
installed. `db:status` shows the PostgreSQL service state, and `db:logs`
displays its fifty most recent log lines.

`db:start` starts PostgreSQL and waits for readiness. Running it again is safe.
`db:stop` stops only the PostgreSQL service and preserves
`madeup-video_postgres-data`. `db:migrate` applies the migrations already
committed to `prisma/migrations/`. `db:seed` deterministically restores the six
titles and fifteen copies and clears rental data.

Reset is deliberately separate and visibly destructive:

```sh
pnpm run db:reset -- --yes
```

The command refuses to run without `--yes`. Before mutation it validates the
toolchain, local database configuration, pinned Compose definition, and exact
volume ownership labels. Only after preflight succeeds does it remove
`madeup-video_postgres-data`, recreate PostgreSQL, apply the committed
migrations, and reseed the development database. It does not derive the
deletion target from `DATABASE_URL`, scan for arbitrary Docker volumes, or
affect unrelated containers and volumes.

## Verification commands

Setup creates the dedicated `madeup_video_test` database without preparing its
schema or fixtures. The integration and end-to-end harnesses apply committed
migrations and prepare that database when those tests run. The harness
continues to reject missing, malformed, non-test, and normal development URLs
before it can reset data.

Application setup and browser-test setup are deliberately separate. On macOS
and Windows, install the one browser used by the end-to-end test
once:

```sh
pnpm exec playwright install chromium
```

On Linux and WSL, install Chromium with its required system dependencies:

```sh
pnpm exec playwright install --with-deps chromium
```

`pnpm test:all` requires this browser installation. The environment
checks—`pnpm run db:config`, `pnpm run db:status`,
`pnpm run db:check`, and `pnpm test:tooling`—do not require Playwright setup.

Run individual checks or the complete test suite:

```sh
pnpm lint
pnpm typecheck
pnpm test:tooling
pnpm test:unit
pnpm test:integration
pnpm test:e2e
pnpm test:all
pnpm build
```

Unit and integration tests are separate Vitest projects. The database
library's integration files run sequentially against the dedicated test database. API
compatibility tests exercise the NestJS application over real HTTP. The single
storefront-owned Playwright journey starts its own API and Next.js server, uses
one Chromium worker with no retries, and resets the same fixtures before it
runs.

The Prisma client under `generated/prisma/`, local environment files, framework
output, Playwright failure artifacts, and installed dependencies are ignored.

## Setup recovery

- **Docker executable missing:** Install Docker with Compose and rerun
  `pnpm run setup`.
- **Docker daemon unavailable:** Start Docker, confirm `docker version` shows a
  server, and rerun the command.
- **Compose unavailable:** Enable the Compose plugin, v2 or later, or
  provide the standalone command.
- **Missing environment file:** Rerun `pnpm run setup`; an existing file is
  never overwritten.
- **Invalid database URL:** Compare `.env` with `.env.example` and `.env.test`
  with `.env.test.example`. Keep the exact course database names and separate
  the development and test databases.
- **Port 5432 already in use:** In `.env`, set `POSTGRES_PORT` to an available
  port and update `DATABASE_URL` to match. In `.env.test`, update
  `TEST_DATABASE_URL` to that same port. This works in POSIX shells,
  PowerShell, and Command Prompt without a shell-specific environment command.
  Do not stop an unrelated database merely to free the port.
- **PostgreSQL does not become healthy:** The readiness error includes recent
  PostgreSQL logs. Run `pnpm run db:logs` for a fresh view, correct the reported
  startup problem, and rerun `pnpm run db:start`.

The root commands use Node.js built-ins and argument arrays rather than
shell-specific interpolation, so the same workflow applies in macOS and Linux
terminals, Windows PowerShell, and WSL where Node, pnpm, Docker, and Compose
are available.

## Continuous integration

Every pull request and every push to `main` runs `.github/workflows/ci.yml`:

- **Always:** lint and the repository tooling tests. They cover files that no
  application or library owns, such as scripts and workflows.
- **Only what changed:** `nx affected -t typecheck test build`. `nx-set-shas`
  chooses the commits to compare. On `main`, that starts from the last commit
  that passed, so a failed run is never skipped over.

A change to the workflow, `nx.json`, the root `package.json` or the lockfile
affects every project. CI uses a PostgreSQL 17 service rather than Compose, and
keeps the `madeup_video` build database separate from the guarded
`madeup_video_test` database.

One limit to know about: a change inside `apps/api` runs the API and admin tests,
but not the shop's browser test, because the shop doesn't depend on the API
project. A change to the shared contracts runs all of them.

When Playwright fails, its screenshots, traces and reports are kept for five
days as the `playwright-failure-evidence` artifact.

## What ships

Each app has a `Dockerfile` and a `docker:build` target. So does `prisma`,
because migrations ship on their own and run before the apps that need them. This
lists what a change reaches, compared with `main`:

```sh
pnpm exec nx show projects --affected --base=main --withTarget=docker:build
```

Build one with `pnpm exec nx run @madeup-video/api:docker:build`. The admin and
storefront images contain their API address, so it's set while building with
`--build-arg API_ORIGIN=...`. If its port isn't 3333, set `API_PORT` the same way.

Two settings are given when a container starts, never while building:

- **API:** `DATABASE_URL`, because passwords don't belong in an image.
- **Storefront:** `API_URL`, the address the shop's own server uses to reach the
  API. Inside a container, `127.0.0.1` is that container and not the API.

Nothing here publishes an image.

## Releasing a database change

[`fixtures/release-compatibility`](fixtures/release-compatibility/README.md) runs
an old and a new API against one table, to show which database changes are safe
while both are live.

## Toolchain decision

See [ADR 0001](docs/decisions/0001-toolchain-versions.md) for the selected
versions, compatibility analysis, and official sources.

## License

This software is available for noncommercial use under the
[PolyForm Noncommercial License 1.0.0](LICENSE.md).

Required Notice: Copyright 2026 Robert Donnelly.
