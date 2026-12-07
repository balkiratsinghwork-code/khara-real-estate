# Khara Real Estate

- Run commands from the repository root. Keep Next.js server components as the default.
- Keep secrets in server-only modules. Never use the Supabase service key from browser code.
- Confirm sessions on the server and check the administrator role for every privileged action.
- Place schema changes in versioned migrations. Never seed fictional listings into a live database.
- Run lint, type checking, unit tests, browser tests, and the production build before release.
- Record verified results and outstanding integration work in PLANS.md and TEST_REPORT.md.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
