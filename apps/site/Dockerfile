# The built files of the public website and the small Caddy that serves them.
# Run `pnpm --filter @raylinea/site build` first: this image only copies out/.
FROM caddy:2.11.4-alpine@sha256:6aeddd44c3078b0f9a35206472a11420648a79c184603ef95957d0a20044cb2b
COPY Caddyfile /etc/caddy/Caddyfile
COPY out /srv
# The commit this image was built from. Every response names it, so a deploy can prove it is live.
ARG RELEASE=local
ENV RELEASE=$RELEASE
EXPOSE 8080
USER nobody
