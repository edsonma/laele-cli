# Builds the web version (web/) and serves it as static files with Caddy.
# Used by Railway; works anywhere Docker does:
#   docker build -t laele-web . && docker run --rm -e PORT=8080 -p 8080:8080 laele-web

# ---- build ----
FROM node:22-alpine AS build
WORKDIR /app

# web/ imports ../slang.json (shared with the Go CLI), so the build context is the repo root
COPY slang.json ./slang.json
COPY web/package.json web/package-lock.json ./web/
# --ignore-scripts: dependencies' install scripts do not run during the build (nothing here needs them)
RUN cd web && npm ci --ignore-scripts
COPY web ./web
RUN cd web && npm run build

# ---- serve ----
FROM caddy:2-alpine

# The stock caddy binary carries a file capability (to bind ports below 1024) that a non-root user
# in a locked-down container may be refused. We only listen on $PORT (>= 1024), so use a plain copy.
RUN cp /usr/bin/caddy /usr/local/bin/caddy-app && adduser -D -H -u 10001 app

COPY web/deploy/Caddyfile /etc/caddy/Caddyfile
COPY --from=build /app/web/dist /srv

# Caddy wants writable config/data directories even though this setup stores nothing.
ENV PORT=8080 XDG_CONFIG_HOME=/tmp/caddy-config XDG_DATA_HOME=/tmp/caddy-data
USER 10001
EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s \
  CMD wget -q -O /dev/null "http://127.0.0.1:${PORT}/" || exit 1

CMD ["caddy-app", "run", "--config", "/etc/caddy/Caddyfile", "--adapter", "caddyfile"]
