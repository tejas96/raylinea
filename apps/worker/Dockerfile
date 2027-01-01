# The image carries Chromium + Noto fonts for Playwright PDF rendering with correct
# Devanagari shaping — the renderer on the `raylinea-documents` queue.
# Base stays node:22-slim + pnpm deploy pruning.
#
# One recipe for the two worker apps: the product's, and with `--build-arg APP=studio-worker` the
# studio's own.
#
# This image runs a TEMPORAL worker. It carries the pre-built workflow bundle and
# no bundler — see the assertion below for why that is the point rather than an omission.
FROM node:22-slim@sha256:83f487e0a63425e5b4d146fb5e5be574bcbe1b7b843d3ebafdd95eaf7767a7e5 AS build
ARG APP=worker
RUN corepack enable
WORKDIR /repo
COPY . .
RUN pnpm install --frozen-lockfile --filter @raylinea/${APP}...
RUN pnpm --filter @raylinea/${APP}... run build

# FAIL THE IMAGE if the workflow bundle is missing. The runtime deliberately has no bundler:
# bundling at boot would need the workflow SOURCE in the image and would move a
# determinism-breaking import from a CI failure to a production one. Without this line the
# image builds fine and the worker refuses to start on the machine instead.
RUN test -s /repo/apps/${APP}/dist/workflow-bundle.js \
    || (echo "workflow bundle missing — the app's build makes it" && exit 1)

# `--legacy` is REQUIRED on pnpm 10: without it `deploy` aborts with
# ERR_PNPM_DEPLOY_NONINJECTED_WORKSPACE unless the workspace sets
# inject-workspace-packages=true. Without the flag the image does not build at all.
RUN pnpm --filter @raylinea/${APP} --prod --legacy deploy /out

# The base is pinned BY DIGEST, as infra/compose.yaml pins postgres: `22-slim` is a moving
# pointer, and an image nobody can re-fetch cannot be the one that was proven. Move it with
# `docker pull node:22-slim` and the digest it resolves to, deliberately.
FROM node:22-slim@sha256:83f487e0a63425e5b4d146fb5e5be574bcbe1b7b843d3ebafdd95eaf7767a7e5
ARG APP=worker
ENV NODE_ENV=production
# Outside any home directory: the browser is installed as root and run as `node`.
ENV PLAYWRIGHT_BROWSERS_PATH=/ms-playwright
WORKDIR /app
COPY --from=build /out .
# Carries dist/workflow-bundle.js with it — the artifact the runtime loads by path.
COPY --from=build /repo/apps/${APP}/dist ./dist
# The Chromium build the pinned `playwright` drives, with the system libraries it needs, and the
# faces every document prints in: Latin and Devanagari (fonts-noto-core) and mono. A
# document whose face is missing prints empty boxes, never an error.
# `playwright` is a dependency of @raylinea/jobs, so it is found from there.
RUN node "$(dirname "$(node -p "require.resolve('playwright/package.json', { paths: [require.resolve('@raylinea/jobs')] })")")/cli.js" install --with-deps chromium \
    && apt-get update \
    && apt-get install -y --no-install-recommends fonts-noto-core fonts-noto-mono \
    && rm -rf /var/lib/apt/lists/*

# The base image carries an unprivileged `node` (uid 1000). Everything above ran as root and the
# copies are owned by root, which is what we want: the runtime may READ its own code and write
# nothing. A container broken into from the network then starts with no way to rewrite the app,
# install a package, or bind a privileged port.
USER node
CMD ["node", "dist/main.js"]
