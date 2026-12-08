# syntax=docker/dockerfile:1
# 构建静态站点，产物交给 Caddy 托管（Caddy 同时负责 HTTPS 与 /api 反代）。
FROM node:26-alpine AS build
# 国内构建可传 --build-arg NPM_REGISTRY=https://registry.npmmirror.com/
ARG NPM_REGISTRY=https://registry.npmjs.org/
ENV NEXT_TELEMETRY_DISABLED=1
WORKDIR /app
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .npmrc ./
RUN PNPM=$(node -p "require('./package.json').packageManager") \
 && npm install -g "$PNPM" --registry="$NPM_REGISTRY" \
 && pnpm install --frozen-lockfile --registry="$NPM_REGISTRY"
COPY . .
RUN pnpm build

FROM caddy:2-alpine
COPY Caddyfile /etc/caddy/Caddyfile
COPY --from=build /app/out /srv
