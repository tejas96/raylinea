# Raylinea public website

This standalone Next.js App Router app serves the public website. It needs no login,
API, database or environment file. The root page is intentionally empty until design approval.

Keep the site's design, colors, copy, components, assets and TypeScript settings local.
Do not import from other apps or workspace packages, including shared configuration.
The workspace supplies package management and quality checks only.

Use the `site` configuration in `.claude/launch.json` or run `pnpm --filter @raylinea/site dev`
from the repository root. Reuse http://localhost:3003 when the site is already running.
