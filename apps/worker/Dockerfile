# Each app builds its own image — node:22-slim + pnpm deploy pruning.
#
# This image runs the TEMPORAL worker. It carries the pre-built workflow bundle and
# no bundler — see the assertion below for why that is the point rather than an omission.
FROM node:22-slim@sha256:83f487e0a63425e5b4d146fb5e5be574bcbe1b7b843d3ebafdd95eaf7767a7e5 AS build
RUN corepack enable
WORKDIR /repo
COPY . .
RUN pnpm install --frozen-lockfile --filter @raylinea/worker...
RUN pnpm --filter @raylinea/worker... run build

# FAIL THE IMAGE if the workflow bundle is missing. The runtime deliberately has no bundler:
# bundling at boot would need the workflow SOURCE in the image and would move a
# determinism-breaking import from a CI failure to a production one. Without this line the
# image builds fine and the worker refuses to start on the machine instead.
RUN test -s /repo/apps/worker/dist/workflow-bundle.js \
    || (echo "workflow bundle missing — run build:workflows" && exit 1)

# `--legacy` is REQUIRED on pnpm 10: without it `deploy` aborts with
# ERR_PNPM_DEPLOY_NONINJECTED_WORKSPACE unless the workspace sets
# inject-workspace-packages=true. Without the flag the image does not build at all.
RUN pnpm --filter @raylinea/worker --prod --legacy deploy /out

# The base is pinned BY DIGEST, as infra/compose.yaml pins postgres: `22-slim` is a moving
# pointer, and an image nobody can re-fetch cannot be the one that was proven. Move it with
# `docker pull node:22-slim` and the digest it resolves to, deliberately.
FROM node:22-slim@sha256:83f487e0a63425e5b4d146fb5e5be574bcbe1b7b843d3ebafdd95eaf7767a7e5
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build /out .
# Carries dist/workflow-bundle.js with it — the artifact the runtime loads by path.
COPY --from=build /repo/apps/worker/dist ./dist

# The base image carries an unprivileged `node` (uid 1000). Everything above ran as root and the
# copies are owned by root, which is what we want: the runtime may READ its own code and write
# nothing. A container broken into from the network then starts with no way to rewrite the app,
# install a package, or bind a privileged port.
USER node
CMD ["node", "dist/main.js"]
