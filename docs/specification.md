# Tenon: lead capture for a furniture restoration studio

Tenon is a small full-stack application. Visitors send an enquiry through a public form, and the studio follows up from an admin table.

**Repository:** `tenon-lead-capture`

**Tech stack:** TypeScript, React, Next.js (App Router), Tailwind CSS, Node.js, Express, PostgreSQL, Zod, Vitest, Playwright, Docker Compose. Everything is free, open source and runs locally.

**Status:** both phases are implemented. The [README](../README.md) explains how to run it. The studio and the people are fictional.

> **After version 2.** The studio needed more than a list, so version 2.1.0 follows a repair until it is finished. Section 19 describes it, and replaces what sections 2, 3 and 8 say about scope and screens.

---

## Contents

1. [Quick start](#1-quick-start)
2. [The problem](#2-the-problem)
3. [Scope in two phases](#3-scope-in-two-phases)
4. [Business rules](#4-business-rules)
5. [Architecture](#5-architecture)
6. [Data](#6-data)
7. [API](#7-api)
8. [Screens](#8-screens)
9. [Decisions](#9-decisions)
10. [Security and privacy](#10-security-and-privacy)
11. [Tests](#11-tests)
12. [Repository structure](#12-repository-structure)
13. [Docker](#13-docker)
14. [Conventions](#14-conventions)
15. [Branches](#15-branches)
16. [Commits](#16-commits)
17. [Implementation plan](#17-implementation-plan)
18. [References](#18-references)
19. [Version 2.1: following the repair](#19-version-21-following-the-repair)

---

## 1. Quick start

How it will run once phase 1 is complete. Requires Docker.

```bash
cp .env.example .env                          # change the database password
docker compose build
docker compose run --rm --no-deps api npm run admin:password   # prints the line to paste into .env
docker compose up -d --wait
```

| Address | What |
|---|---|
| `http://localhost:3000` | Public form |
| `http://localhost:3000/admin` | Admin table, after signing in |

To develop without containers, except for the database:

```bash
cp apps/api/.env.example apps/api/.env        # same database password as above
cp apps/web/.env.example apps/web/.env
npm ci
npm run admin:password                        # prints the line to paste into apps/api/.env
docker compose up -d --wait postgres
npm run migrate
npm run dev
```

---

## 2. The problem

The studio receives enquiries by email. Some are lost, some are answered twice, and nobody knows which ones are still waiting.

It needs two things: a form that is easy to use, and one list that shows what has not been answered yet. It does not need a CRM.

**The guiding rule of this project is proportion.** Each addition must solve a problem that a small studio really has. What was left out is listed in the next section, with the reason.

---

## 3. Scope in two phases

### Phase 1: the request

| Item | Delivery |
|---|---|
| Public form | Name, email and message, responsive, validated in the browser and on the server |
| Admin view | Table of enquiries, change of status (New / Contacted) and deletion |
| REST API | Express, with `GET`, `POST`, `PATCH` and `DELETE` |
| Database | PostgreSQL, created by migration files |
| Setup | `.env.example` for each application, and a README |
| **Sign-in** | One administrator. Not in the original request, but the table shows personal data, so it cannot be open |

### Phase 2: what real use would reveal

| Problem | Solution |
|---|---|
| A visitor clicks twice, or the connection drops | Repeated submissions are recognised and saved once |
| Bots fill in the form | Hidden trap field and a limit per address |
| Two people update the same enquiry | The second is warned instead of overwriting the first |
| The table grows | Filter by status and pages |
| Someone asks what happened to an enquiry | Activity log without personal data |
| Personal data is kept for ever | Command that removes old enquiries |

### Left out

| Item | Reason |
|---|---|
| Several users and roles | One small team shares the follow-up |
| Email notifications | Needs a mail provider. The table is the agreed place to look |
| Paid captcha | The trap field and the limit are enough at this volume |
| Hosting | The request is for local use |
| Queues, cache, microservices | Nothing here needs them |

---

## 4. Business rules

| # | Rule | Phase |
|---|---|---|
| R01 | Name has 1 to 100 characters, email up to 254 in a valid format, message 10 to 2,000. Spaces at the ends are removed | 1 |
| R02 | A new enquiry starts as `new`. It can move to `contacted` and back | 1 |
| R03 | Only a signed-in administrator can read, change or delete enquiries | 1 |
| R04 | Deleting is permanent and asks for confirmation | 1 |
| R05 | Newest enquiries come first | 1 |
| R06 | The same submission sent again does not create another enquiry | 2 |
| R07 | A submission with the trap field filled in is discarded, with the same answer as a valid one | 2 |
| R08 | Each address can send 5 enquiries every 10 minutes | 2 |
| R09 | A change based on outdated information is refused | 2 |
| R10 | The activity log keeps the action, the time and the enquiry's identifier, never its content | 2 |
| R11 | Enquiries older than 12 months can be removed by a command | 2 |

---

## 5. Architecture

### 5.1 Topology

```mermaid
flowchart LR
    visitor([Visitor])
    admin([Administrator])

    subgraph app [Tenon]
        web["web<br/>Next.js"]
        api["api<br/>Express"]
        db[("PostgreSQL")]
    end

    visitor -->|"form"| web
    admin -->|"admin table"| web
    web -->|"/api/* forwarded"| api
    api --> db
```

The browser talks to a single address. Next.js forwards `/api/*` to Express, so there is no CORS configuration and the session cookie belongs to one origin. In Docker, only `web` is published.

### 5.2 Layers of the API

```mermaid
flowchart TB
    routes["routes<br/>HTTP: status codes, headers, cookies"] --> services["services<br/>rules R01 to R11"]
    services --> repositories["repositories<br/>SQL"]
    contracts["contracts<br/>Zod schemas shared with web"] --> routes
```

Three layers are enough. Services receive repositories as arguments, which keeps them testable without a dependency injection framework.

### 5.3 Domain model

```mermaid
classDiagram
    direction LR
    class Lead {
        +UUID id
        +string name
        +string email
        +string message
        +LeadStatus status
        +int version
        +Date createdAt
    }
    class LeadStatus {
        <<enumeration>>
        new
        contacted
    }
    class ActivityEntry {
        +UUID leadId
        +Action action
        +Date occurredAt
    }
    class Session {
        +string tokenHash
        +Date expiresAt
    }
    Lead --> LeadStatus
    Lead "1" ..> "*" ActivityEntry : recorded as
```

### 5.4 Sending an enquiry

```mermaid
sequenceDiagram
    autonumber
    participant V as Visitor
    participant W as web
    participant A as api
    participant D as PostgreSQL

    V->>W: fills in the form and sends
    W->>W: validates with the shared schema
    W->>A: POST /api/leads with an Idempotency-Key
    A->>A: limit, validation, trap field
    A->>D: INSERT ... ON CONFLICT DO NOTHING
    A--xW: connection lost
    V->>W: sends again
    W->>A: same key, same content
    A->>D: already there, nothing is inserted
    A-->>W: 201
    W-->>V: "Thank you"
```

### 5.5 Two people, one enquiry

```mermaid
sequenceDiagram
    autonumber
    participant X as Anna
    participant Y as Bruno
    participant A as api

    X->>A: GET /api/leads (version 1)
    Y->>A: GET /api/leads (version 1)
    X->>A: PATCH, If-Match "1", contacted
    A-->>X: 200, version 2
    Y->>A: PATCH, If-Match "1"
    A-->>Y: 412: it has changed
    Note over Y: the row is refreshed and Bruno decides again
```

---

## 6. Data

```mermaid
erDiagram
    LEADS {
        uuid id PK
        varchar name
        varchar email
        varchar message
        lead_status status
        int version
        uuid idempotency_key UK
        char content_hash
        timestamptz created_at
        timestamptz updated_at
    }
    SESSIONS {
        char token_hash PK
        timestamptz expires_at
    }
    ACTIVITY_LOG {
        bigint id PK
        uuid lead_id
        varchar action
        timestamptz occurred_at
    }
    LEADS ||..o{ ACTIVITY_LOG : "recorded as, no foreign key"
```

`ACTIVITY_LOG.lead_id` has no foreign key on purpose: the entry must survive the deletion of the enquiry.

**Phase 1**

```sql
-- 001_create_leads.sql
CREATE TYPE lead_status AS ENUM ('new', 'contacted');

CREATE TABLE leads (
    id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    name        varchar(100)  NOT NULL CHECK (length(btrim(name)) > 0),
    email       varchar(254)  NOT NULL,
    message     varchar(2000) NOT NULL CHECK (length(message) >= 10),
    status      lead_status   NOT NULL DEFAULT 'new',
    created_at  timestamptz   NOT NULL DEFAULT now(),
    updated_at  timestamptz   NOT NULL DEFAULT now()
);

CREATE INDEX leads_newest ON leads (created_at DESC, id DESC);
```

```sql
-- 002_create_sessions.sql
CREATE TABLE sessions (
    token_hash  char(64)    PRIMARY KEY,
    expires_at  timestamptz NOT NULL
);
```

**Phase 2**

```sql
-- 003_recognise_repeated_submissions.sql
ALTER TABLE leads
    ADD COLUMN idempotency_key uuid UNIQUE,
    ADD COLUMN content_hash    char(64);
```

```sql
-- 004_detect_conflicting_changes.sql
ALTER TABLE leads ADD COLUMN version integer NOT NULL DEFAULT 1;
```

```sql
-- 005_index_leads_by_status.sql
CREATE INDEX leads_status_newest ON leads (status, created_at DESC, id DESC);
```

```sql
-- 006_create_activity_log.sql
CREATE TABLE activity_log (
    id           bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    lead_id      uuid        NOT NULL,
    action       varchar(30) NOT NULL,
    occurred_at  timestamptz NOT NULL DEFAULT now()
);
```

PostgreSQL and the chosen version of Zod both count an emoji as one character, so the limits agree on both sides. The browser's `maxlength` attribute counts it as two, so the form does not use it.

A migration that has reached `main` is never edited. A correction is a new file.

---

## 7. API

| Method | Path | Access | Success |
|---|---|---|---|
| `POST` | `/api/leads` | Public | `201` |
| `GET` | `/api/leads` | Administrator | `200` |
| `PATCH` | `/api/leads/:id` | Administrator | `200` |
| `DELETE` | `/api/leads/:id` | Administrator | `204` |
| `POST` | `/api/session` | Public | `204` and a cookie |
| `GET` | `/api/session` | Administrator | `204` |
| `DELETE` | `/api/session` | Administrator | `204` |
| `GET` | `/api/health` | Public | `200` |

### Create

```http
POST /api/leads
Content-Type: application/json
Idempotency-Key: 5a0c9a0e-6a55-4f0f-9f6c-0d1c0b6a7c11
```

```json
{
  "name": "Helena Costa",
  "email": "helena@example.com",
  "message": "I have a 1950s armchair with a loose leg. Could you repair it?"
}
```

The answer is `{ "received": true }`. It does not include the identifier, because the visitor has no use for it. `Idempotency-Key` is optional: the form always sends it, and other clients may choose not to.

### List

`GET /api/leads?status=new&limit=25&cursor=...`

```json
{
  "items": [
    {
      "id": "0c5b0c0e-3a53-4a7e-8a55-8a3a1f0e6b1d",
      "name": "Helena Costa",
      "email": "helena@example.com",
      "message": "I have a 1950s armchair with a loose leg. Could you repair it?",
      "status": "new",
      "version": 1,
      "createdAt": "2027-03-16T13:05:00.000Z"
    }
  ],
  "nextCursor": null
}
```

`status`, `limit`, `cursor` and `version` arrive in phase 2. Until then, the list returns the 200 newest enquiries. `limit` is 25 by default and 100 at most.

### Errors

Errors follow Problem Details (RFC 9457):

```json
{
  "type": "about:blank",
  "title": "Some fields need attention",
  "status": 400,
  "errors": { "email": ["Enter a valid email address"] }
}
```

| Status | When |
|---|---|
| `400` | Invalid fields, header or cursor, or malformed JSON |
| `401` | Not signed in, or wrong password |
| `403` | Request from another origin |
| `404` | Enquiry not found |
| `412` | The enquiry has changed since it was read. The answer includes it, as it is now, in `current` |
| `413` | Body larger than 16 KB |
| `422` | Same `Idempotency-Key` with different content |
| `428` | `PATCH` without `If-Match` |
| `429` | Too many attempts, with `Retry-After` |

### One schema, both sides

```ts
import { z } from "zod";

export const leadStatus = z.enum(["new", "contacted"]);

// PostgreSQL cannot store the null character in text.
const text = z.string().refine((value) => !value.includes("\0"), "Remove the invalid character").trim();

export const createLead = z.object({
  name: text.min(1, "Enter your name").max(100, "Use up to 100 characters"),
  email: text.max(254, "Use up to 254 characters").pipe(z.email("Enter a valid email address")),
  message: text
    .min(10, "Tell us a little more, at least 10 characters")
    .max(2000, "Use up to 2,000 characters"),
});

export type CreateLead = z.infer<typeof createLead>;
```

The browser uses it to help the visitor. The server uses it to protect the data. Only the second one is a guarantee.

---

## 8. Screens

| Screen | Behaviour |
|---|---|
| **Form** | One column. Errors appear beside each field and are announced to screen readers. What was typed is never lost after an error |
| **Thank you** | Confirms that the message arrived and says what happens next |
| **Sign in** | One password field. The same message for every failure |
| **Admin table** | Name, email, message, date, status and actions. On small screens, each row becomes a card |

The admin table has five states, all designed: loading, empty, filled, error and "someone else changed this". Every screen works with the keyboard alone.

---

## 9. Decisions

| # | Decision | Alternative and why not |
|---|---|---|
| 1 | **Express separate from Next.js** | Next.js could serve the API by itself, with less to run. The request asks for Express, and the separation lets another client use the API |
| 2 | **Same address through forwarding** | CORS with a cookie between addresses works, but needs more configuration and is easier to get wrong |
| 3 | **SQL files and the `pg` driver** | An ORM would add a tool and a language to learn for three tables |
| 4 | **Sessions in PostgreSQL** | A JWT cannot be cancelled when signing out without keeping state anyway |
| 5 | **One password in the environment, stored as a hash** | A user table, invitations and password recovery are out of proportion |
| 6 | **Permanent deletion** | Marking as deleted would keep personal data that someone asked to remove |
| 7 | **Version number to detect conflicts** | Locking the row while someone looks at it would block the other person |
| 8 | **Limits kept in memory** | Correct for a single process. With several, they would move to PostgreSQL |

---

## 10. Security and privacy

| Risk | Treatment |
|---|---|
| Admin open to anyone | Checked in the API on every request. Hiding the page is not protection |
| Stolen session | Cookie `HttpOnly` and `SameSite=Strict`, plus `Secure` outside local use. Only a hash of the token is stored. Expires after 8 hours |
| Password guessing | `scrypt`, constant-time comparison, 5 attempts every 15 minutes |
| Requests forged from another site | `SameSite=Strict` and a check of the `Origin` header on changes |
| SQL injection | Parameters only, never text joined into SQL |
| Malicious text in a message | React escapes it. The project does not use `dangerouslySetInnerHTML` |
| Forged address to escape the limit | Next.js neither adds the visitor's address when it forwards a request nor removes a forged one, so `apps/web/server.ts` sets it. Express trusts exactly that one hop, and `api` is not published |
| Personal data in logs | Logs record method, path, status and duration, never the body |
| More data than needed | Only three fields. The form says what they are for |

---

## 11. Tests

| # | Scenario | Expected | Phase |
|---|---|---|---|
| L01 | Valid enquiry | `201`, saved as `new` | 1 |
| L02 | Message with 9 characters, and with 10 | `400`, then `201` | 1 |
| L03 | Several invalid fields | One message for each field | 1 |
| L04 | Malformed JSON, and a body over 16 KB | `400` and `413` | 1 |
| L05 | List, change or delete without signing in | `401` each time | 1 |
| L06 | Change of status and back | Saved, `updated_at` moves | 1 |
| L07 | Status that does not exist | `400` | 1 |
| L08 | Deletion, then a second deletion | `204`, then `404` | 1 |
| L09 | Signing out | The old cookie stops working | 1 |
| L10 | Sixth wrong password in 15 minutes | `429` | 1 |
| L11 | Change sent from another origin | `403` | 1 |
| L12 | HTML in the message | Shown as text | 1 |
| L13 | Same key and content, five times at once | One enquiry | 2 |
| L14 | Same key, different content | `422` | 2 |
| L15 | Trap field filled in | `201`, nothing saved | 2 |
| L16 | Sixth enquiry in 10 minutes | `429` | 2 |
| L17 | Two changes from the same version | `200`, then `412` | 2 |
| L18 | New enquiries arrive while paging | None repeated, none skipped | 2 |
| L19 | Two enquiries created at the same instant | Both appear once across pages | 2 |
| L20 | Deletion | Log entry without name, email or message | 2 |
| L21 | Removal of old enquiries | Older than 12 months removed, the rest kept | 2 |
| L22 | Whole journey in the browser: send, sign in, contact, delete | Works on a phone and a desktop size | 1 |
| L23 | Accessibility check of every screen | No serious violation | 1 |
| L24 | Message of 5 emojis, of 10 emojis, and text with a null character | `400`, `201` and `400`, never `500` | 1 |

API tests run against a real PostgreSQL, not a mock, because rules such as L13 and L17 live in the database.

---

## 12. Repository structure

```
tenon-lead-capture/
├── README.md
├── docker-compose.yml
├── .env.example
├── package.json                npm workspaces
├── packages/
│   └── contracts/              Zod schemas and types, used by both sides
├── apps/
│   ├── api/
│   │   ├── migrations/         SQL files, applied in order
│   │   ├── src/
│   │   │   ├── leads/          routes, service, repository
│   │   │   ├── session/        routes, service, repository
│   │   │   ├── http/           errors, origin check, limits, request log
│   │   │   ├── db/             connection, migration runner
│   │   │   ├── config.ts       environment, validated at startup
│   │   │   ├── app.ts
│   │   │   └── server.ts
│   │   ├── test/
│   │   ├── .env.example
│   │   └── Dockerfile
│   └── web/
│       ├── server.ts           starts Next.js, adds the visitor's address
│       ├── src/app/            form, thank you, admin, sign in
│       ├── src/components/
│       ├── src/lib/            API client
│       ├── e2e/                Playwright
│       ├── .env.example
│       └── Dockerfile
└── docs/
    └── adr/
```

---

## 13. Docker

```yaml
name: tenon

services:
  postgres:
    image: postgres:17-alpine
    command: ["postgres", "-c", "shared_buffers=32MB", "-c", "max_connections=20"]
    environment:
      POSTGRES_DB: tenon
      POSTGRES_USER: tenon
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD}
    volumes:
      - postgres-data:/var/lib/postgresql/data
    ports:
      - "127.0.0.1:5432:5432"
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U tenon -d tenon"]
      interval: 5s
      timeout: 3s
      retries: 20
    deploy:
      resources:
        limits: { memory: 128m }

  migrate:
    build: { context: ., dockerfile: apps/api/Dockerfile }
    image: tenon-api
    command: ["npm", "run", "migrate"]
    environment:
      DATABASE_URL: postgres://tenon:${POSTGRES_PASSWORD}@postgres:5432/tenon
    depends_on:
      postgres: { condition: service_healthy }
    restart: "no"

  api:
    build: { context: ., dockerfile: apps/api/Dockerfile }
    image: tenon-api
    environment:
      PORT: "4000"
      DATABASE_URL: postgres://tenon:${POSTGRES_PASSWORD}@postgres:5432/tenon
      ADMIN_PASSWORD_HASH: ${ADMIN_PASSWORD_HASH}
      PUBLIC_ORIGIN: http://localhost:3000
      COOKIE_SECURE: "false"
    depends_on:
      migrate: { condition: service_completed_successfully }
    healthcheck:
      test: ["CMD", "node", "-e", "fetch('http://localhost:4000/api/health').then(r => process.exit(r.ok ? 0 : 1), () => process.exit(1))"]
      interval: 10s
      timeout: 3s
      retries: 10
    restart: unless-stopped
    deploy:
      resources:
        limits: { memory: 128m }

  web:
    build:
      context: .
      dockerfile: apps/web/Dockerfile
      args:
        # Next.js fixes the forwarding address when it builds
        API_URL: http://api:4000
    ports:
      - "127.0.0.1:3000:3000"
    depends_on:
      api: { condition: service_healthy }
    healthcheck:
      test: ["CMD", "node", "-e", "fetch('http://localhost:3000').then(r => process.exit(r.ok ? 0 : 1), () => process.exit(1))"]
      interval: 10s
      timeout: 3s
      retries: 10
    restart: unless-stopped
    deploy:
      resources:
        limits: { memory: 256m }

volumes:
  postgres-data:
```

The whole environment has a ceiling of about 512 MB. Images use Node.js 22, are built in stages and run without root.

`.env.example`:

```dotenv
POSTGRES_PASSWORD=change-me
# Generate with: docker compose run --rm --no-deps api npm run admin:password
ADMIN_PASSWORD_HASH=
```

`npm run admin:password` needs no database. The hash is written without the `$` sign, which Docker Compose would try to interpret. `ADMIN_PASSWORD_HASH` may be empty at that point, but the server refuses to start without it.

---

## 14. Conventions

| Topic | Rule |
|---|---|
| **Language** | Everything in English: screens, code, comments, documentation, commits and pull requests |
| **Licences** | Only free and open source tools |
| **Local and light** | Runs on one computer, with a memory limit on every container |
| **TypeScript** | `strict` everywhere. No `any` |
| **Secrets** | Never committed. Example files hold placeholders only |
| **Dependencies** | Each new one is justified in the message of the commit that adds it |
| **Proportion** | An idea outside the scope becomes an issue, not a surprise in a branch |

---

## 15. Branches

**`main` contains only what works.** Every task starts in its own branch and stays in validation until it is proven.

| Prefix | For |
|---|---|
| `feat/` | New behaviour |
| `fix/` | Correction |
| `docs/` | Documentation |
| `chore/` | Tools and configuration |
| `experiment/` | Ideas that may be discarded |

```bash
git switch main && git pull
git switch -c feat/public-form
git push -u origin feat/public-form
gh pr create --draft --fill
```

A branch reaches `main` when:

1. all checks pass, on top of the latest `main`;
2. the behaviour was tried by hand;
3. the documentation matches;
4. the repository owner approves. An AI assistant never merges.

An idea that did not work is closed without merging, with the reason written down.

---

## 16. Commits

**Each finished task or feature produces a commit.** The history should tell how the project was built, and a reader should be able to follow it without opening the code.

| Rule | In practice |
|---|---|
| **One subject per commit** | If the message needs "and" to join two subjects, there are two commits. A shared purpose, such as "status and its test", is one |
| **Commit while working** | Made when each piece is ready, never by dividing a finished project afterwards |
| **Always in a working state** | Types, lint and tests pass in every commit, not only in the last one |
| **Tests travel with the behaviour** | They belong in the same commit |
| **Clear message** | Imperative, up to 72 characters, says what changed. The body explains why, when it is not obvious |
| **Refactoring alone** | Never mixed with new behaviour |
| **No squash** | Branches are merged with **rebase**, so every commit reaches `main` |

```bash
gh pr merge --rebase --delete-branch
```

In the repository settings, "Allow rebase merging" is the only option enabled.

**Size.** The project is expected to have **at least 40 distinct commits**. The plan below has 50. Corrections found during validation come on top of that. The number is reached by working in small steps, not by splitting a change that only makes sense whole, and not with empty commits.

| Good | Avoid |
|---|---|
| `Refuse a change based on an outdated version` | `fix` |
| `Show the error beside each field` | `form updates` |
| `Limit enquiries to 5 every 10 minutes` | `add rate limit, fix styles, update readme` |

---

## 17. Implementation plan

Each heading is a branch. Each line is a commit.

### Phase 1

**First commit, straight to `main`**

1. `Describe the project before building it`

**`chore/foundation`**

2. `Set up the npm workspaces with strict TypeScript`
3. `Add linting and formatting`
4. `Check every pull request on GitHub`
5. `Run PostgreSQL with Docker Compose`
6. `Record the first architecture decisions`

**`feat/api-core`**

7. `Start the Express API with a health check`
8. `Validate the environment at startup`
9. `Answer errors as problem details`
10. `Log requests without personal data`
11. `Connect to PostgreSQL and close it cleanly`
12. `Apply SQL migrations in order`

**`feat/leads-api`**

13. `Create the leads table`
14. `Share the lead schemas between web and API`
15. `Receive enquiries`
16. `List enquiries, newest first`
17. `Change the status of an enquiry`
18. `Delete an enquiry`

**`feat/admin-session`**

19. `Create the sessions table`
20. `Generate the hash of the admin password`
21. `Sign in with a session cookie`
22. `Sign out and cancel the session`
23. `Require a session to manage enquiries`
24. `Limit sign-in attempts`
25. `Refuse changes that come from another origin`

**`feat/public-form`**

26. `Start the Next.js application with Tailwind`
27. `Forward API calls to Express`
28. `Design the page layout`
29. `Add the enquiry form`
30. `Show the error beside each field`
31. `Thank the visitor after sending`

**`feat/admin-table`**

32. `Add the sign-in page`
33. `Show the enquiries in a table`
34. `Change the status from the table`
35. `Confirm before deleting an enquiry`
36. `Turn the table into cards on small screens`

**`chore/phase-one-delivery`**

37. `Package both applications with Docker`
38. `Test the whole journey in the browser`
39. `Check the accessibility of every screen`
40. `Rewrite the README as a short setup guide`

**Phase 1 ends here, tagged `v1.0.0`.** It is complete and usable by itself. Commit 40 moves this specification to `docs/specification.md`, because whoever receives the project needs a short README.

### Phase 2

**`feat/safe-submissions`**

41. `Recognise a repeated submission`
42. `Discard enquiries sent by bots`
43. `Limit enquiries to 5 every 10 minutes`

**`feat/safe-changes`**

44. `Refuse a change based on an outdated version`
45. `Explain in the table that someone else changed the enquiry`

**`feat/find-enquiries`**

46. `Filter enquiries by status`
47. `Load enquiries in pages`

**`feat/data-care`**

48. `Record activity without personal data`
49. `Remove enquiries older than 12 months`

**`docs/version-two`**

50. `Document what changed in version 2`

**Phase 2 ends with the tag `v2.0.0`**, because `PATCH` starts to require `If-Match`.

The management routes are written in `feat/leads-api` and protected in `feat/admin-session`. Until the second branch is merged, the application is for local use only, and no version is tagged.

| Branch | Ready when |
|---|---|
| `feat/leads-api` | L01 to L04, L06 to L08 and L24 pass |
| `feat/admin-session` | L05, L09 to L11 pass |
| `chore/phase-one-delivery` | L12, L22, L23 pass |
| `feat/safe-submissions` | L13 to L16 pass |
| `feat/safe-changes` | L17 passes |
| `feat/find-enquiries` | L18, L19 pass |
| `feat/data-care` | L20, L21 pass |

---

## 18. References

- Next.js: https://nextjs.org/docs
- Express: https://expressjs.com/
- PostgreSQL: https://www.postgresql.org/docs/current/
- Zod: https://zod.dev/
- Tailwind CSS: https://tailwindcss.com/docs
- Playwright: https://playwright.dev/docs/intro
- RFC 9457, Problem Details for HTTP APIs: https://www.rfc-editor.org/rfc/rfc9457
- RFC 9110, HTTP Semantics (`If-Match`, `412`): https://www.rfc-editor.org/rfc/rfc9110
- OWASP Session Management Cheat Sheet: https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html
- WCAG 2.2: https://www.w3.org/TR/WCAG22/

---

## 19. Version 2.1: following the repair

| # | Rule |
|---|---|
| R12 | An enquiry is new, contacted, quoted, in the workshop, finished or declined. The studio can move it to any stage |
| R13 | A quoted enquiry has an amount. Amounts are stored in pence |
| R14 | An enquiry has up to 3 photos, in JPEG, of up to 700 KB each. Only the studio sees them, and they are deleted with it |
| R15 | Anyone with the tracking code sees the kind of piece, the stage, the date and the quote once it was sent. Never the name, email, message, photos or notes |
| R16 | Each address can look up 30 codes every 10 minutes |

| Screen | Behaviour |
|---|---|
| **Home** | What the studio does, a before and after comparison, the form and common questions |
| **Follow a repair** | Asks for the code, and shows the stage. It is also the page that thanks the visitor |
| **Enquiries** | Summary, search, stages with their counts, and the list |
| **Enquiry** | Message, photos, next step, quote, notes, client, history and deletion |

| # | Scenario | Expected |
|---|---|---|
| L25 | From quote to finished | Each stage is saved and appears in the history |
| L26 | Quoted without an amount | `400` |
| L27 | Search with `%` | Found as typed, not as a pattern |
| L28 | Summary | Counts, oldest waiting enquiry and total of open quotes |
| L29 | Photos | In order, only for the studio, deleted with the enquiry |
| L30 | Another kind of file, a large photo, a fourth photo | `400` |
| L31 | Tracking code | Stage and quote, nothing personal |
| L32 | Many wrong codes | `404`, then `429` |

`POST /api/leads` accepts bodies of up to 3 MB, for the photos. Every other address keeps the limit of 16 KB.
