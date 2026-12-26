# Database workflow: Drizzle Kit + Cloudflare D1 via cf

This project uses Cloudflare D1 in runtime and Drizzle Kit for schema-driven SQL generation.

You edit your schema in TypeScript, generate SQL with Drizzle Kit, and then apply that SQL to D1 using `cf`.

- Runtime DB: Cloudflare D1 (bound as `DB` in `cloudflare.config.ts`)
- ORM: Drizzle ORM (D1 driver)
- SQL generation: Drizzle Kit
- Application of SQL: `cf d1 migrations apply` or `cf d1 raw` (local or remote)

## Prerequisites

- Node & npm
- cf CLI (see `devDependencies`): `npm i -D cf`
- Cloudflare account credentials for remote ops:
    - `CLOUDFLARE_ACCOUNT_ID`
    - `CLOUDFLARE_D1_TOKEN` (used by npm scripts as `CLOUDFLARE_API_TOKEN`)
- D1 database binding configured in `cloudflare.config.ts`:

```ts
env: {
    DB: bindings.d1({
        name: "bento-web-db",
        id: "<DATABASE_ID>",
    }),
    ASSETS: bindings.assets(),
}
```

The `cloudflare.config.ts` modes select the matching database:

- `staging` mode: `bento-web-db-staging`
- `prod` mode and default configuration: `bento-web-db`

## Source of truth

- Define and evolve your schema in `src/db/schema.ts`.
- Runtime Drizzle uses the D1 binding via `src/db/index.ts`:

```ts
import { drizzle } from "drizzle-orm/d1";
import * as schema from "./schema";
export const getDb = (d1: D1Database) => drizzle(d1, { schema });
```

## Generate SQL from the schema

Use Drizzle Kit to emit SQL files into `./drizzle`:

- Via npm script (preferred):
    - `npm run db:generate`
- Or directly:
    - `npx drizzle-kit generate`

Drizzle Kit reads `drizzle.config.ts`. The `dbCredentials.url` that points to `file:local.db` is only for Drizzle Kit tooling (migrations/typegen) — it is not used by the app at runtime.

## Apply SQL to D1

Apply SQL with the D1 migrations workflow. `cloudflare.config.ts` does not store `migrations_dir`, so the scripts pass `--dir drizzle`:

- Local: `npm run db:migrate:local`
    - Equivalent to `cf d1 migrations apply <database-id> --local --dir drizzle`
- Remote production: `npm run db:migrate`
    - Equivalent to `cf d1 migrations apply <database-id> --dir drizzle`
- Remote staging: `npm run db:migrate:staging`
    - Equivalent to `cf d1 migrations apply <staging-database-id> --dir drizzle --mode staging`

For ad-hoc SQL or manually applying a single file, use `cf d1 raw`. Note that `cf d1 raw` writes to the remote database unless you pass `--local`, and it accepts SQL with `--sql` (it does not support Wrangler's `--file` or `--command` options).

- Local:
    - Single file: `npm run db:execute:local -- --sql "$(cat ./drizzle/0001_add_users.sql)"`
    - Ad-hoc SQL: `npm run db:execute:local -- --sql "PRAGMA table_info('users');"`
- Remote production:
    - Single file: `npm run db:execute -- --sql "$(cat ./drizzle/0001_add_users.sql)"`
    - Ad-hoc SQL: `npm run db:execute -- --sql "SELECT count(*) FROM users;"`
- Remote staging:
    - Use `npm run db:execute:staging -- --sql "<SQL>"`

Notes:

- `npm run db:execute*` scripts are wrappers around `cf d1 raw <database-id>` (see `package.json`).
- You can run multiple statements in one `--sql` value by separating them with semicolons; you can also run multiple files in order by invoking the command multiple times.
- Use the migrations workflow for generated Drizzle migrations so applied migrations are recorded in D1's `d1_migrations` table.

## Typical dev flow

1. Edit `src/db/schema.ts`.
2. Generate SQL: `npm run db:generate` (outputs to `./drizzle`).
3. Apply locally to your local D1 database: `npm run db:migrate:local`.
4. Test locally (`npm run dev`).
5. When satisfied, apply remotely: `npm run db:migrate` (or `npm run db:migrate:staging`).

## Resetting or seeding (optional)

- Reset (destructive):
    - `npm run db:execute:local -- --sql "DROP TABLE IF EXISTS users;"`
- Seed example:
    - `npm run db:execute:local -- --sql "INSERT INTO users (id, name) VALUES ('u1', 'Demo');"`

## Environment notes

- Runtime URLs in auth: set `BETTER_AUTH_URL` and optionally `BETTER_AUTH_TRUSTED_ORIGINS` in Cloudflare for the target Worker (or your local `.env`) to control allowed origins.
- No separate Node SQLite driver is used in runtime; only D1.

## Troubleshooting

- "no such table": ensure you ran `db:generate` and applied the new SQL to the correct target (local vs remote) and the selected mode matches the intended D1 binding in `cloudflare.config.ts`.
- Permissions on remote: ensure `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_D1_TOKEN` are exported in your shell when running the remote scripts.
