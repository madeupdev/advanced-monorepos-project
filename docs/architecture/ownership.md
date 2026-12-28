# Ownership

Each project names its owner in the `metadata` of its `project.json`.
`.github/CODEOWNERS` asks the same person to review changes to that folder. This
course has one maintainer, so every entry is the same. In a team they would be
different people or groups.

CODEOWNERS only requests a review. Requiring approval before merging is a branch
protection setting on GitHub, and this repository doesn't configure it.

| Project | Responsible for | Owner |
| --- | --- | --- |
| @madeup-video/storefront | The shop's pages | @robdonn |
| @madeup-video/admin | The staff inventory app | @robdonn |
| @madeup-video/api | The HTTP API both apps use | @robdonn |
| @madeup-video/api-e2e | HTTP tests of the API | @robdonn |
| @madeup-video/admin-e2e | Browser tests of the admin app | @robdonn |
| @madeup-video/contracts | The shapes the API and apps agree on | @robdonn |
| @madeup-video/rental-domain | Rental rules, with no framework code | @robdonn |
| @madeup-video/database | Prisma access, on the server only | @robdonn |
| @madeup-video/ui | Shared visual components | @robdonn |
| @madeup-video/testing | Test data and test database helpers | @robdonn |
| @madeup-video/migrations | The database schema and its migrations | @robdonn |
| @madeup-video/repository-tooling | Checks that cover the whole repository | @robdonn |

## Do we need another library?

Code can stay a folder inside a project until there's a reason to move it. Ask:

1. Does it run somewhere different, such as only on the server?
2. Does it need its own rule about what it can depend on?
3. Do two or more projects use it?
4. Would someone else own it?
5. Would its tests be useful on their own?

One strong yes can be enough. `database` is a library because it must never reach
the browser.

**Turned down: a library for `PosterArt`.** It runs where `ui` runs, follows the
same rules and has the same owner, so a separate project would add files without
adding a boundary. It stays inside `ui`.
