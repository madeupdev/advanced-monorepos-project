# Workspace boundaries

The storefront and API are explicit applications under `apps/storefront` and
`apps/api`; the root package retains database ownership, while
`@madeup-video/repository-tooling` owns repository-wide validation and tooling.
Workspace projects exist only when they carry an ownership,
runtime, dependency, public-contract, or useful task boundary.

| Project | Responsibility | Why it is a project |
| --- | --- | --- |
| storefront | Next.js pages and storefront-only components | Deployable browser-facing application |
| api | NestJS HTTP endpoints and composition | Deployable server application |
| api-e2e | Real-HTTP API compatibility verification | Deployable-boundary test project |
| contracts | Runtime request schemas and API-facing rental types | Public compatibility boundary |
| rental-domain | Framework-neutral rental decisions | Isolated business-rule boundary |
| database | Prisma access and persistence operations | Server-only runtime boundary |
| ui | Modest reusable visual primitives | Shared visual ownership boundary |
| testing | Reusable fixtures and test support | Test-only dependency boundary |
| migrations | Prisma schema and migrations | Ships on its own, before the apps that need it |
| repository-tooling | Repository-wide architecture, lifecycle, and configuration checks | Workspace-level validation boundary |

The five entries from `contracts` through `testing` are the complete approved
public library set. Repository tooling is an internal workspace project, not a
library that application code may consume. A candidate must add a meaningful
boundary, not merely provide another folder name. See
[ownership](ownership.md) for the questions to ask first.

## Tag dimensions

Every project will be classified independently by:

- purpose: application, contract, domain, data access, UI, testing, or tooling;
- runtime: browser, server, or universal; and
- scope: storefront, rental, shared, or workspace.

These names are conventions for this workspace. They are not universal Nx
standards. Their value comes from the dependency decisions they encode.

## Allowed directions

Every dependency must satisfy all three tag dimensions:

| Source | Allowed target purposes |
| --- | --- |
| application | contract, domain, data access, UI |
| contract | contract |
| domain | contract, domain |
| data access | contract, domain, data access |
| UI | contract, UI |
| testing | application, contract, domain, data access, UI, testing |

Browser projects may depend only on browser or universal projects. Server
projects may depend only on server or universal projects. The universal
storefront contains server-rendered pages and browser consumers, but all
database access belongs to the dedicated server API.

Storefront scope may consume storefront, rental, and shared code. Rental scope
may consume rental and shared code. Shared scope may consume only shared code.

The end-to-end files under `apps/storefront/tests` belong to the storefront
project. API HTTP compatibility belongs to `api-e2e`. Library tests live beside the
library they check, and tooling tests remain under the root `tests` directory. The test lint override permits
`@madeup-video/testing`; application source does not receive that exception.
Production code therefore cannot depend on test fixtures.

The database adapter, the test database helper and `prisma/seed.ts` have exact-file allowances
for the generated Prisma client at `generated/prisma/client`. Generated Prisma output is not an Nx
project or a handwritten architectural dependency, and its established output
contract remains unchanged. The allowance applies to no other source file or
import.

## Public entry points

Each library is a pnpm workspace package. The `exports` field in its
`package.json` names its public entry point, `src/index.ts`. Consumers import
the package by name rather than reaching into internal files. Internal modules
remain free to change without expanding the public contract.

`testing` also exports `database`, `environment`, and `setup`. They stay
separate because importing them reads the test settings or connects to the test
database.

A project lists every library it imports in its own `package.json`, using
`workspace:*`. pnpm links only what is listed, so an undeclared import fails. The
root package lists no libraries, because every project can see what is
installed at the root.

Accepted:

```ts
import type { TitleSummary } from "@madeup-video/contracts";
```

Rejected:

```ts
import { getDatabase } from "@madeup-video/database"; // from browser UI
import { getDatabase } from "../libs/database/src/lib/database"; // deep import
```

Run `pnpm lint` for the repository-wide boundary check or pass a focused file
to `pnpm exec eslint` while diagnosing an edge.

## Rejected candidates

`PosterArt` is not a separate project. It shares ownership, runtime, release
cadence, and task execution with `ui`, so extracting it would create navigation
cost without a new enforceable boundary. It remains a module inside `ui`.

The same test rejects both extremes: do not place unrelated code in a generic
shared library, and do not create one library per folder when ownership,
runtime, dependencies, and task execution remain identical.
