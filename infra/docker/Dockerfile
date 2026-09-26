# Static production image for the homelab. Build context is the repo root:
#   docker compose build   (see ../../docker-compose.yml)

# --- Build stage -------------------------------------------------------------
FROM node:22-alpine AS build
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run build

# --- Runtime stage -----------------------------------------------------------
FROM nginx:1.27-alpine

# Replace the stock config (listens on :80 as root, writes under /var) with one
# that runs unprivileged on :8080 and only writes to /tmp.
RUN rm -f /etc/nginx/conf.d/default.conf
COPY infra/docker/nginx.conf /etc/nginx/nginx.conf
COPY --from=build /app/dist /usr/share/nginx/html

USER nginx
EXPOSE 8080
