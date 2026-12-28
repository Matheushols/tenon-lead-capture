# 3. Run TypeScript in Node.js without a build

**Status:** accepted

## Context

The API and the web application share Zod schemas. Compiling them would mean building one package before the other, in development, in tests and in Docker.

## Decision

Node.js 22.18 and later run TypeScript by removing the types. The API and the shared package are executed from their source files. `tsc` only checks types.

## Consequences

- No build step or loader for the API, and stack traces show the real lines.
- Imports carry the `.ts` extension, and syntax that produces code, such as `enum`, is not allowed.
