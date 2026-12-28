# ADR 0001: Toolchain versions

- Status: Accepted
- Decision date: 2026-07-28
- Last verified: 2026-12-27
- Policy correction date: 2026-07-29
- Versions updated: 2026-12-26, from Node.js `24.18.0` and pnpm `11.17.0`
- Package versions updated: 2026-12-27

## Context

The course project will evolve from a standalone Next.js application into an Nx monorepo with a Next.js storefront, NestJS API, Prisma, Vitest, and Playwright. Developers and CI therefore need one Node.js and pnpm policy that is inside the supported range of every intended tool.

The repository must not assume that Corepack is bundled with Node.js. Node.js documents Corepack as experimental and states that it is no longer distributed beginning with Node.js 25.

## Decision

Use these exact repository tool versions:

| Tool | Selected version | Repository declaration |
| --- | --- | --- |
| Node.js | `26.15.1` | `.tool-versions` and `engines.node` |
| pnpm | `12.31.0` | `.tool-versions`, `packageManager` and `engines.pnpm` |

`pnpm-workspace.yaml` owns repository-level pnpm policy:

```yaml
engineStrict: true
pmOnFail: error
```

`engineStrict: true` makes pnpm reject packages that are incompatible with the
active Node.js version instead of proceeding after an engine warning.
`pmOnFail: error` makes pnpm reject an active pnpm version that differs from
the exact `packageManager` declaration. It disables pnpm's default
`download` response, so pnpm cannot silently download or switch to the
declared release.

The policy file intentionally has no application workspace globs yet. It owns
root pnpm settings while there is only one application; later lectures will
expand it with `apps/*` and `libs/*`.

Install pnpm explicitly with npm:

```sh
npm install --global pnpm@12.31.0
```

The `packageManager` field remains useful to tools that understand it, but the setup path does not depend on Corepack. The container images install pnpm with npm for the same reason.

pnpm 12 also records its own exact version in a short first section of `pnpm-lock.yaml`. Keep that section when resolving conflicts.

## Compatibility baseline

The following exact releases were consulted when this decision was verified. The package versions were updated on 2026-12-27. Each one is added in the lecture that needs it.

| Intended tool | Version reviewed | Node.js requirement or support statement | Conclusion for Node.js `26.15.1` |
| --- | --- | --- | --- |
| pnpm | `12.31.0` | The package requires Node.js 18 or later | Supported |
| Nx | `24.2.1` | Nx 24 supports Node.js 26, 24, and `^22.12.0` | Supported |
| Next.js | `16.5.3` | Node.js `>=20.9.0` | Supported |
| NestJS | `12.7.6` | The package requires Node.js 20 or later | Supported |
| Prisma ORM | `7.10.1` | The package accepts `>=24.0`, and Prisma says it tests Active and Maintenance LTS lines, but its requirements table does not list Node.js 26 by name | Accepted; covered by this repository's tests |
| Vitest | `5.1.2` | Node.js `^22.12.0`, `^24.0.0` or `>=26.0.0` | Supported |
| Playwright | `1.66.1` | Current documentation supports the latest Node.js 22, 24, or 26 | Supported |

Node.js `26.15.1` was selected because it was the latest patch of the newest LTS line on the verification date. Node.js 26 became LTS on 2026-10-28 and is supported until 2029-04-30, a year longer than Node.js 24. Node.js 27 was still an alpha release.

The planned Nx integrations also overlap with the reviewed framework releases: `@nx/next` supports Next.js `>=14 <17`, `@nx/nest` supports NestJS 10 to 12, and `@nx/playwright` supports Playwright `^1.36.0`. Some packages are held back on purpose. Prisma stays on 7.10.1 because the client and adapter packages have no version 8 yet. TypeScript stays on 6 because Nx and `typescript-eslint` don't support 7. webpack stays on 5.107 because API builds from 5.108 and 5.109 fail when they create the Prisma client, and later releases fail to build it.

Nx packages and `@nx/*` plugins must use the same exact version when they are introduced.

## Official sources

- Node.js release status and exact LTS patch: [Node.js releases](https://nodejs.org/en/about/previous-releases) and [Node.js release schedule](https://github.com/nodejs/Release)
- Node.js Corepack distribution status: [Node.js Corepack documentation](https://nodejs.org/download/release/latest-v22.x/docs/api/corepack.html)
- pnpm installation, Node.js compatibility, and npm installation path: [pnpm installation](https://pnpm.io/installation)
- pnpm project settings, `engineStrict`, and `pmOnFail`: [pnpm settings](https://pnpm.io/settings)
- pnpm exact release: [pnpm on npm](https://www.npmjs.com/package/pnpm/v/12.31.0) and [pnpm 12 release notes](https://pnpm.io/blog/releases/12.0)
- Nx Node.js compatibility matrix: [Nx with Node.js](https://nx.dev/docs/technologies/node/introduction)
- Nx exact release: [Nx on npm](https://www.npmjs.com/package/nx/v/24.2.1)
- Nx integration compatibility: [Next.js](https://nx.dev/docs/technologies/react/next/introduction), [NestJS](https://nx.dev/docs/technologies/node/nest/introduction), [Vitest](https://nx.dev/docs/technologies/test-tools/vitest/introduction), and [Playwright](https://nx.dev/docs/technologies/test-tools/playwright/introduction)
- Next.js minimum Node.js version: [Next.js installation](https://nextjs.org/docs/app/getting-started/installation)
- Next.js exact package metadata: [Next.js 16.5.3 package manifest](https://github.com/vercel/next.js/blob/v16.5.3/packages/next/package.json)
- NestJS Node.js requirement: [NestJS first steps](https://docs.nestjs.com/first-steps) and [NestJS migration guide](https://docs.nestjs.com/migration-guide)
- NestJS exact release: [NestJS releases](https://github.com/nestjs/nest/releases)
- Prisma runtime requirements: [Prisma system requirements](https://www.prisma.io/docs/orm/reference/system-requirements)
- Prisma exact release: [Prisma changelog](https://www.prisma.io/changelog)
- Vitest runtime requirement and exact release: [Vitest repository](https://github.com/vitest-dev/vitest) and [Vitest v5.1.2 release](https://github.com/vitest-dev/vitest/releases/tag/v5.1.2)
- Playwright runtime requirement and exact release: [Playwright installation](https://playwright.dev/docs/intro) and [Playwright release notes](https://playwright.dev/docs/release-notes)

## Consequences

- Developers and CI use the same exact Node.js and pnpm versions.
- `pnpm-workspace.yaml` fails incompatible Node.js and pnpm environments at
  the repository boundary.
- Frozen installation is reproducible from `pnpm-lock.yaml`.
- `node_modules/` is ignored, so installation does not create untracked
  repository state.
- A version manager may read `.tool-versions`, but asdf, mise, or any other manager remains optional.
- Future version changes require updating this ADR, every repository declaration, regenerating the lockfile with the selected pnpm version, and rerunning the complete compatibility verification.
