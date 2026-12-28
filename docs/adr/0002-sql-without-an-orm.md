# 2. SQL files and the `pg` driver

**Status:** accepted

## Context

The project has a handful of tables, and some rules depend on PostgreSQL itself: a unique key that stops repeated submissions, and an update that only succeeds on the expected version.

## Decision

Migrations are SQL files applied in order by a small runner. Queries are written in SQL, always with parameters.

## Consequences

- What runs in the database is what is written in the repository.
- Row types are declared by hand, so tests run against a real PostgreSQL.
- A migration that has reached `main` is never edited. A correction is a new file.
