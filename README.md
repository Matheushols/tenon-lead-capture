# Tenon

From the first enquiry to the finished repair, for a furniture restoration studio. Clients describe a piece, send photos and follow the work with a code. The studio answers, quotes and moves each piece through the workshop.

Built with TypeScript, React, Next.js, Tailwind CSS, Express, PostgreSQL and Zod. The studio is fictional.

## Run it

You need Docker.

```bash
cp .env.example .env                          # change the database password
docker compose build
docker compose run --rm --no-deps api npm run admin:password   # prints the line to paste into .env
docker compose up -d --wait
```

| Address | What |
|---|---|
| http://localhost:3000 | Home page and enquiry form |
| http://localhost:3000/track | Follow a repair with its code |
| http://localhost:3000/admin | The studio, after signing in |

Use only letters, digits, `-` and `_` in the database password, because it becomes part of an address. It is stored when the database is created: to change it later, change it in PostgreSQL too.

`docker compose down` stops everything and keeps the enquiries.

## Look after the data

Remove enquiries older than 12 months. This is permanent, and nothing runs it by itself:

```bash
docker compose exec api npm run leads:remove-old
```

See what happened to the enquiries, including deleted ones. The log has no personal data:

```bash
docker compose exec postgres psql -U tenon -c "SELECT * FROM activity_log ORDER BY id DESC LIMIT 20"
```

## Develop

You need Node.js 22.18 or later, and Docker for the database.

```bash
cp .env.example .env                          # the database password
cp apps/api/.env.example apps/api/.env        # the same password, inside DATABASE_URL
cp apps/web/.env.example apps/web/.env
npm ci
npm run admin:password                        # prints the line to paste into apps/api/.env
docker compose up -d --wait postgres
npm run migrate
npm run dev
```

| Command | What it does |
|---|---|
| `npm test` | Unit and API tests, against a real PostgreSQL |
| `npm run test:e2e` | Browser and accessibility tests. The first time, run `npx playwright install chromium` |
| `npm run typecheck` | Checks types |
| `npm run lint` | Checks code and formatting |

The tests create databases of their own and do not touch the enquiries. They connect with the `DATABASE_URL` of `apps/api/.env`.

## Settings

| File | Variable | Meaning |
|---|---|---|
| `.env` | `POSTGRES_PASSWORD` | Database password |
| `.env`, `apps/api/.env` | `ADMIN_PASSWORD_HASH` | Hash of the admin password |
| `apps/api/.env` | `PORT` | Port of the API |
| `apps/api/.env` | `DATABASE_URL` | Address of the database |
| `apps/api/.env` | `PUBLIC_ORIGIN` | Address of the site. Changes sent from any other are refused |
| `apps/api/.env` | `COOKIE_SECURE` | `false` only for local use without HTTPS |
| `apps/web/.env` | `API_URL` | Where the site forwards `/api/*` |

## How it is organised

| Folder | What |
|---|---|
| `apps/web` | Screens, in Next.js. Forwards `/api/*` to the API |
| `apps/api` | REST API, in Express, and the SQL migrations |
| `packages/contracts` | Zod schemas used by both |
| `docs` | [Specification](docs/specification.md) and [decisions](docs/adr) |

What changed in each version is in [CHANGELOG.md](CHANGELOG.md).
