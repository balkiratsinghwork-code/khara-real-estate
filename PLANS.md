# Implementation milestones

| Milestone | Completed work and verification |
| --- | --- |
| Foundation | Next.js App Router, strict TypeScript, Tailwind, ESLint, Vitest and Playwright configured. Brand tokens, self-hosted fonts and architectural imagery added. |
| Database and authentication | Three PostgreSQL migrations applied locally. Supabase Auth, customer sessions, administrator role checks, RLS, password recovery and administrator TOTP verified. Owner bootstrap verified as repeat-safe. |
| Public marketplace | Editorial homepage, database-driven catalog and locations, property galleries, journal, contact, legal and SEO routes. Desktop and mobile layouts inspected and correction checks completed. |
| Customer workflows | Tested guest and registered wishlists, comparison, inquiries, contact messages, visit scheduling, account history and EMI estimates. Verified signup and password recovery using local Mailpit. |
| Administration | Protected inventory editor and preview, publication controls, private media, lead inboxes, customer controls, editable site content and journal, analytics and audit history. Verified creation through archival and checked all administration destinations. |
| Integrations | Durable Resend outbox, manual and scheduled retry entry points, WhatsApp links and optional Google sign-in and Maps embed. Preview uses private filesystem media. Live provider testing remains dependent on the owner's services. |
| Quality and handover | Lint, type checking, 9 unit tests, 2 database integration tests, 9 production-build browser tests and the production build passed. The browser suite verifies the private preview frame policy. Visual artifacts, README, owner guide and verification report are available in the workspace. |
| Source export | Packaged source, image originals, public screenshots, migrations, tests and local setup and GitHub instructions. Verified a browser download and a clean installation and build from the archive. |
