#!/usr/bin/env bash
# Makes a fresh cloud machine ready to build and run Raylinea. Run it again after each pause or
# restart: a step that is already done is quick. Usage: bash .qa/cloud/start.sh
set -uo pipefail
cd "$(git rev-parse --show-toplevel)" || exit 1
ROOT="$PWD"
say() { printf '\n== %s\n' "$1"; }
need() { command -v "$1" >/dev/null 2>&1; }
SUDO=""; [ "$(id -u)" = 0 ] || SUDO="sudo"

say "git: full history and the base branch"
[ "$(git rev-parse --is-shallow-repository)" = true ] && git fetch -q --unshallow origin
git fetch -q origin main chore/frontend-cleanup '+refs/heads/build/*:refs/remotes/origin/build/*'
git fetch -q origin '+refs/heads/main:refs/remotes/origin/main' '+refs/heads/chore/frontend-cleanup:refs/remotes/origin/chore/frontend-cleanup'

say "paths of the Mac"
# The owner can paste the whole .env.local of the Mac into the cloud environment. A variable of the
# environment wins over the file, so the folder names of the Mac must lead to this checkout.
MAC=/Volumes/works-space/raylinea-redesign
[ -e "$MAC" ] || { $SUDO mkdir -p "$(dirname "$MAC")" && $SUDO ln -s "$ROOT" "$MAC"; }
ls -ld "$MAC"

say "node 22 and pnpm"
if [ "$(node -v 2>/dev/null | cut -d. -f1)" != v22 ]; then
  export NVM_DIR="${NVM_DIR:-$HOME/.nvm}"
  # shellcheck disable=SC1091
  if [ -s "$NVM_DIR/nvm.sh" ]; then . "$NVM_DIR/nvm.sh"; nvm install 22 && nvm alias default 22 && nvm use 22
  else npm install -g n && $SUDO env "PATH=$PATH" n 22; hash -r; fi
fi
node -v
WANT="$(node -p "require('./package.json').packageManager.split('@')[1]")"
[ "$(pnpm -v 2>/dev/null)" = "$WANT" ] || npm install -g "pnpm@$WANT"

say "gitleaks (commit hook) and oasdiff (pnpm check:openapi)"
T="$(mktemp -d)"
need gitleaks || { curl -fsSL https://github.com/gitleaks/gitleaks/releases/download/v8.30.1/gitleaks_8.30.1_linux_x64.tar.gz | tar -xz -C "$T" gitleaks && $SUDO install "$T/gitleaks" /usr/local/bin/; }
if ! need oasdiff; then
  curl -fsSL -o "$T/o.tgz" https://github.com/oasdiff/oasdiff/releases/download/v1.31.0/oasdiff_1.31.0_linux_amd64.tar.gz &&
    echo "0177d4bc0bf04f4061e9277795b77335ee100a43b508e94fce5c46de083bbede  $T/o.tgz" | sha256sum -c - &&
    tar -xz -C "$T" -f "$T/o.tgz" && $SUDO install "$(find "$T" -type f -name oasdiff | head -1)" /usr/local/bin/
fi

say "docker"
if ! docker info >/dev/null 2>&1; then
  $SUDO sh -c 'nohup dockerd >/tmp/dockerd.log 2>&1 &'
  for _ in $(seq 1 60); do docker info >/dev/null 2>&1 && break; sleep 1; done
fi
docker info >/dev/null 2>&1 && echo "docker runs" || { echo "docker does NOT run:"; tail -5 /tmp/dockerd.log; }

say "packages"
pnpm install --frozen-lockfile && pnpm turbo build --concurrency=50%

say "containers"
# On Linux a container reads these files as another user, so they must be readable. Development keys only.
[ -f infra/temporal/pki/jwt/jwks.json ] || bash infra/temporal/scripts/make-dev-pki.sh
chmod -R a+rX infra/temporal/pki
pnpm infra:up

say "settings: .env.local"
[ -f .env.local ] || { cp .env.example .env.local; sed -i "s|/ABSOLUTE/PATH/TO|$ROOT|g" .env.local; }
# The keys come from the cloud environment. The Anthropic key has another name there, so that the
# session itself keeps the owner's plan and never spends this key.
put() { # put <name> <value>
  [ -n "$2" ] || { echo "  $1: not set"; return; }
  grep -v "^$1=" .env.local > .env.local.tmp; printf '%s=%s\n' "$1" "$2" >> .env.local.tmp; mv .env.local.tmp .env.local; echo "  $1: set"
}
put ANTHROPIC_API_KEY "${RAYLINEA_ANTHROPIC_API_KEY:-${ANTHROPIC_API_KEY:-}}"
for k in BILLING_GATEWAY_KEY_ID BILLING_GATEWAY_KEY_SECRET BILLING_GATEWAY_WEBHOOK_SECRET WHATSAPP_ACCESS_TOKEN \
  WHATSAPP_PHONE_NUMBER_ID WHATSAPP_BUSINESS_ACCOUNT_ID WHATSAPP_API_VERSION WHATSAPP_WEBHOOK_VERIFY_TOKEN WHATSAPP_TEST_NUMBERS; do
  put "$k" "${!k:-}"
done

say "database"
set -a; . ./.env.local; set +a
pnpm db:migrate && pnpm --filter @raylinea/api pack:publish
DATABASE_URL="${DATABASE_URL/raylinea_dev/raylinea_test}" DATABASE_ADMIN_URL="${DATABASE_ADMIN_URL/raylinea_dev/raylinea_test}" pnpm db:migrate

say "result"
docker ps --format '{{.Names}}  {{.Status}}'
git status --short | head
