# Family Chalk Planner in a container.  docker compose up -d   (see docs/docker.md)
# Everything the board keeps (database, settings key, uploads, caches, nightly backups) lives in /data.

# The screens (React) are built here, in a stage of their own: the image itself has no build tools.
# They're the same files on every platform, so they're built once, on the builder's own platform: never
# under emulation (an arm64 build under QEMU crashed in npm ci with "Illegal instruction")
FROM --platform=$BUILDPLATFORM node:26-bookworm-slim AS screens
WORKDIR /build
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund --loglevel=error
COPY vite.config.ts ./
COPY web ./web
COPY shared ./shared
RUN npm run build

# The board's own packages. Fonts, icon sets and the OCR's language data are big and rarely change: each
# goes into a layer of its own (timestamps zeroed, so a rebuild makes the same layer), and an update
# downloads only the layers that changed
FROM node:26-bookworm-slim AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --no-audit --no-fund --loglevel=error && npm cache clean --force \
 && for g in fonts:@fontsource icons:@iconify-json ocr:tesseract.js-core ocr:@tesseract.js-data; do \
      mkdir -p /layers/${g%%:*}/node_modules && mv node_modules/${g#*:} /layers/${g%%:*}/node_modules/; \
    done \
 && find /layers /app -exec touch -h -d @0 {} +

FROM node:26-bookworm-slim

# Optional face finder for photo framing (OpenCV, ~220 MB): docker build --build-arg WITH_FACE=true .
ARG WITH_FACE=false
# The version, for Home Assistant: the same image runs as its app (family-chalk-planner-ha)
ARG VERSION=dev
LABEL io.hass.type="app" \
      io.hass.version="${VERSION}" \
      io.hass.arch="amd64|aarch64" \
      org.opencontainers.image.source="https://github.com/joshua-d-miller/family-chalk-planner"

ENV NODE_ENV=production \
    NODE_OPTIONS=--disable-warning=ExperimentalWarning \
    PORT=3002 \
    BIND=0.0.0.0 \
    DATA_DIR=/data \
    PUID=1000 \
    PGID=1000

WORKDIR /app
COPY --link --from=deps /layers/fonts/ ./
COPY --link --from=deps /layers/icons/ ./
COPY --link --from=deps /layers/ocr/ ./
COPY --link --from=deps /app/ ./

COPY server ./server
COPY clipart ./clipart
COPY shared ./shared
COPY public ./public
COPY --from=screens /build/web/dist ./web/dist
COPY face ./face
COPY deploy/setup-face.sh deploy/docker-entrypoint.sh ./deploy/
COPY LICENSE NOTICE README.md CHANGELOG.md ./

RUN if [ "$WITH_FACE" = "true" ]; then \
      apt-get update && apt-get install -y --no-install-recommends python3 python3-venv curl ca-certificates && \
      bash deploy/setup-face.sh /app && \
      apt-get purge -y curl && apt-get autoremove -y && rm -rf /var/lib/apt/lists/* /root/.cache; \
    fi \
 && chmod 755 deploy/docker-entrypoint.sh \
 && mkdir -p /data

VOLUME /data
EXPOSE 3002
HEALTHCHECK --interval=60s --timeout=5s --start-period=20s \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||3002)+'/api/health').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"

# Starts as root only to make /data belong to PUID:PGID, then runs the board as that user.
ENTRYPOINT ["/app/deploy/docker-entrypoint.sh"]
CMD ["node", "server/chalkboard.js"]
