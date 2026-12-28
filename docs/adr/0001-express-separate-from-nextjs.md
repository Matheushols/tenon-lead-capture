# 1. Express separate from Next.js

**Status:** accepted

## Context

The request asks for a REST API built with Express and a site built with Next.js. Next.js could serve the API by itself.

## Decision

Two applications: `apps/web` shows the screens and `apps/api` owns the rules and the data. Next.js forwards `/api/*` to Express, so the browser talks to a single address.

## Consequences

- Another client can use the API without the site.
- There is no CORS configuration, and the session cookie belongs to one origin.
- There are two processes to run, and the forwarding address is fixed when Next.js builds.
