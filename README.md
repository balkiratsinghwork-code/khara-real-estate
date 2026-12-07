# Khara Real Estate

A Next.js marketplace for residential and commercial property in Punjab and North India. The public site, customer account and owner dashboard read the same PostgreSQL data.

## Requirements

- Node.js 24 LTS and npm
- Docker for the Supabase local stack
- A dedicated Supabase project for production
- A Resend account and verified sender domain for business notifications

## Local development

1. Run `npm ci`.
2. Run `npm run db:start`. This starts the local Supabase stack and applies the SQL migrations under `supabase/migrations/`.
3. Copy `.env.example` to `.env.local`. Get the local API URL, anonymous key and service-role key from `npx supabase status -o env`, then enter them as `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` and `SUPABASE_SERVICE_ROLE_KEY`.
4. Set `NEXT_PUBLIC_APP_URL=http://localhost:3000`. The local Mailpit inbox at `http://127.0.0.1:54324` captures signup and recovery email for testing.
5. Run `npm run db:seed` to load 24 fictional listings, market locations and three sample guides. Run `npm run dev` and open `http://localhost:3000`.
6. Open `/signup` to register. Confirm the account from the Mailpit verification email, using the browser session that requested it.

The preview uses the same PostgreSQL migrations, GoTrue and PostgREST against a smaller local test stack. Local-only `LOCAL_MEDIA_DIR` enables private filesystem media if `DEMO_MODE=true` and the Supabase URL is loopback. Leave both options disabled with a hosted project. `PREVIEW_ORIGIN` optionally permits one exact, trusted preview origin for browser mutations. A Codex HTTPS preview origin also enables framing by ChatGPT hosts. Keep this setting unset in production.

### Initial owner

Set `ADMIN_EMAIL` and `ADMIN_INITIAL_PASSWORD` in your server environment. Use a unique password with at least 14 characters. Run `npm run admin:bootstrap` once, then remove the initial password from your environment. The script stops when an administrator already exists. It never resets an existing password.

Open `/admin/login` directly. The customer portal uses `/login` and `/signup`. Change a password from the account settings, or use `/forgot-password` to request a recovery link. Enable a time-based authenticator under **Admin → Security**. Once an authenticator is verified, the admin pages and API require its second factor.

## Hosting and environment

1. Create a dedicated Supabase project. Configure the Auth site URL and redirect allow list for the production domain and `/auth/callback`. Turn on email confirmation and configure a reliable Auth SMTP provider for verification and recovery.
2. Apply the versioned migrations in order with the Supabase CLI (`npx supabase link --project-ref YOUR_PROJECT_REF` and `npx supabase db push`) or your database migration pipeline. The migration creates a private `khara-media` bucket. Attach any additional hosted storage policies only after reviewing the server-only access model.
3. Set the Supabase URL and anonymous key in the public application configuration. Store the service-role key in the application host’s private secret manager. Set `NEXT_PUBLIC_APP_URL` to the canonical HTTPS origin.
4. Run the one-time administrator bootstrap against the intended project. Confirm that the initial admin can sign in. Review the initial property categories and locations, then add or import approved listings and photography.
5. Review and edit legal text, brand, business contact information and public content in the dashboard. Set up backups and verify restoration of both PostgreSQL and object storage before taking live submissions.
6. Run the verification commands, build with `npm run build` and start the Node service with `npm start` behind HTTPS. Use a persistent Next.js-compatible hosting environment.

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_APP_URL` | Canonical HTTPS origin for pages, links and Auth redirects |
| `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase project endpoint and public key |
| `SUPABASE_SERVICE_ROLE_KEY` | Private server key for authorized admin, outbox and Storage operations |
| `ADMIN_EMAIL` and `ADMIN_INITIAL_PASSWORD` | First owner bootstrap only |
| `ADMIN_NOTIFICATION_EMAIL` | Fallback owner recipient. The private notification setting takes precedence |
| `RESEND_API_KEY` and `EMAIL_FROM` | Server-only Resend key and verified sender, for example `Khara Real Estate <hello@your-domain.example>` |
| `EMAIL_RETRY_SECRET` | Optional private bearer value for scheduled outbox retries |
| `NEXT_PUBLIC_MAPS_API_KEY` | Optional domain-restricted Google Maps Embed API key |
| `GOOGLE_AUTH_ENABLED` | Enable after configuring the Google identity provider in Supabase |

### Email delivery

Verify the sender domain in Resend and configure the required DNS records. Set the sender and private key on the host, set the owner recipient under **Admin → Email settings**, then run **Send test email**.

Business requests and their email jobs are committed together before notification is attempted. A missing provider or recipient leaves the job in the outbox. Failed jobs use bounded retries and can be retried from the admin inbox. To automate retries, schedule a POST to `/api/email/retry` with `Authorization: Bearer <EMAIL_RETRY_SECRET>`. Without a scheduler, use the dashboard retry controls. A `sent` state means provider acceptance. Supabase Auth uses its separate SMTP settings for account messages.

### Demo data

Sample listings are fictional, flagged in the app and excluded from the production sitemap. The seed command refuses remote Supabase URLs. Use `npm run db:seed -- --remove` on the local stack to archive demonstration listings and remove sample articles while preserving any inquiry records. Generated architectural images illustrate fictional inventory. Use approved photographs for actual properties.

## Verification

```sh
npm run lint
npm run typecheck
npm run test
npm run test:integration
npm run test:e2e
npm run build
```

The browser suite uses an isolated, seeded local database and Mailpit. Install a Playwright Chromium browser with `npx playwright install chromium` if no system Chromium is available. The suite creates isolated accounts and listings and verifies database persistence, ownership, administration, email queue behavior and the public interface. See TEST_REPORT.md for executed results.

Owner workflows are described in OWNER_GUIDE.md. Data and authorization rules are versioned in the SQL migrations. Do not place real credentials in source, public CMS fields, scripts or test fixtures.
