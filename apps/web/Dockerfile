FROM node:22-alpine AS manifests
WORKDIR /app
COPY package.json package-lock.json ./
COPY packages/contracts/package.json packages/contracts/
COPY apps/web/package.json apps/web/

FROM manifests AS build
RUN npm ci --workspace=@tenon/web --workspace=@tenon/contracts --include-workspace-root
COPY tsconfig.base.json ./
COPY packages/contracts packages/contracts
COPY apps/web apps/web
# Next.js fixes the forwarding address when it builds.
ARG API_URL
ENV API_URL=$API_URL NEXT_TELEMETRY_DISABLED=1
RUN npm run build --workspace=@tenon/web && rm -rf apps/web/.next/cache

FROM manifests AS dependencies
RUN npm ci --omit=dev --workspace=@tenon/web --workspace=@tenon/contracts

FROM node:22-alpine
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1
WORKDIR /app
COPY --from=dependencies /app ./
COPY packages/contracts packages/contracts
COPY --from=build --chown=node:node /app/apps/web apps/web
WORKDIR /app/apps/web
USER node
CMD ["node", "server.ts"]
