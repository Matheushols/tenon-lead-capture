FROM node:22-alpine AS dependencies
WORKDIR /app
COPY package.json package-lock.json ./
COPY packages/contracts/package.json packages/contracts/
COPY apps/api/package.json apps/api/
RUN npm ci --omit=dev --workspace=@tenon/api --workspace=@tenon/contracts

FROM node:22-alpine
ENV NODE_ENV=production NPM_CONFIG_UPDATE_NOTIFIER=false
WORKDIR /app
COPY --from=dependencies /app ./
COPY packages/contracts packages/contracts
COPY apps/api apps/api
WORKDIR /app/apps/api
USER node
CMD ["node", "src/server.ts"]
