# Releasing a database change

Two small APIs read the same table. The old one expects a `name` column, and the
new one expects `display_name`. Run them side by side to see which database
changes are safe while both versions are live.

Start the database first with `pnpm run setup`. Then start both APIs:

```sh
pnpm demo:release start
```

In a second terminal, look at each one and apply a change:

```sh
curl http://127.0.0.1:4001
curl http://127.0.0.1:4002
pnpm demo:release change rename
pnpm demo:release reset
```

| Database | Old API | New API |
| --- | --- | --- |
| Before any change | Works | Fails |
| `rename` in one step | Fails | Works |
| `expand` | Works | Works |
| `contract`, after `expand` | Fails | Works |

`expand` is the only state where both work, so that's when the new API can
replace the old one. Run `contract` only when no old API is left, including any
you might roll back to.

`pnpm demo:release check` runs every step and compares the results with this
table.

These APIs only read. If the old version also writes, it keeps writing to `name`
alone, so the new column needs to be kept in step until the old one is gone.

The demo uses its own `release_demo` schema and never touches the shop's tables.
