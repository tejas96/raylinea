# Raylinea public website

The public website started from the official `create-next-app@15.5.21` empty App Router template.
It needs no login, API, database or environment file. The root page is intentionally empty
until design approval.

Keep the site's design, colors, copy, components, assets and TypeScript settings local.
Do not import from other apps or workspace packages, including shared configuration.
The workspace supplies package management and quality checks only.

## Adding a screen

- Agree on the screen and design before implementation. Create folders only as needed.
- Keep the document shell in `app/layout.tsx`. Each `page.tsx` composes its route's sections.
- Keep a section's component, styles and interaction logic together in a private folder
  beside its page, for example `app/_sections/hero/`. Name files after their purpose.
- Search the site before adding a component. When two sections share the same behavior,
  extract it to their nearest common owner inside this app.
- Keep static content in Server Components. Put client boundaries around interactive
  pieces such as a draggable sun so the rest of the page can stay server-rendered.
- Update this guide when structure or commands change. Verify the running site at phone
  and desktop widths after visual changes.

## Running locally

Use the `site` configuration in `.claude/launch.json` or run `pnpm --filter @raylinea/site dev`
from the repository root. Reuse http://localhost:3003 when the site is already running.
