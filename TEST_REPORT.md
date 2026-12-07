# Verification report

The production build ran at `http://localhost:3000` with isolated PostgreSQL, Supabase Auth, PostgREST and Mailpit services. The preview used private filesystem media because the full local Storage container exceeded the Cloud disk allocation. No production database, SMTP account or customer data was used.

| Check | Final result |
| --- | --- |
| `npm run lint` | Passed |
| `npm run typecheck` | Passed |
| `npm run test` | 9 passed |
| `npm run test:integration` | 2 passed against PostgreSQL |
| `npm run test:e2e` | 9 passed in Chromium against the production build |
| `npm run build` | Passed |
| Owner bootstrap | Created one owner in the test database. A second run preserved the existing owner |
| Demo seed | Repeated successfully with 24 published fictional listings |
| Password recovery | Local mail, callback, password change and login with the new password verified |
| Route smoke checks | Sitemap and robots available. All 16 protected administration destinations checked. Missing public property returned HTTP 404 |

## Coverage

The browser suite covered customer signup and email confirmation, catalog filtering, guest wishlist merge, inquiry history, retry-safe guest submissions, contact and visit persistence, private media upload, publication and price visibility, lead status changes, archival, authorization boundaries, MFA enrollment and challenge, comparison, mobile filters and gallery navigation. Database tests covered concurrent idempotent submissions, outbox claiming, simulated transport failures, public search, unpublished inventory and hidden addresses.

The responsive suite checked seven public routes at 360, 390, 768, 1024, 1440 and 1920 pixels. This archive includes selected public production screenshots in `qa/`. Inspection covered the homepage, catalog, property gallery, contact form, customer login and signup, customer account, administrator login and dashboard, and mobile home and property screens. This was a focused accessibility review. A formal WCAG audit remains outstanding.

Earlier regressions included malformed JSON containment for media references, an erroneous draft-page HTTP status caused by a shared streaming fallback, and an unencoded authenticator QR image. The final production run exercised the corrected paths.

The embedded preview failed because the app rejected all frames. The Codex preview build now allows ChatGPT frame ancestors. Chromium verified embedding from a simulated ChatGPT host and rejection from an unrelated origin. The default build policy denies framing. The private portal still requires its own sign-in session. A direct browser navigation to the portal was verified to redirect to OpenAI sign-in.

## Integration and implementation notes

- Live Resend acceptance and inbox delivery require `RESEND_API_KEY`, `EMAIL_FROM` and a configured owner recipient. The local suite verified durable queuing, retry state and lead preservation on failure.
- Hosted Supabase database and Storage, production Auth SMTP, Google OAuth, map embeds with a real API key and scheduler-triggered email retries are configured through the deployment instructions. Live-provider verification requires the owner’s services.
- The property editor presents seven ordered sections on one page. It supports draft preview after a first save, media selection and separate draft and publish actions. Replacing a library asset uses a new upload and updated references.
- Catalog map mode shows the selected listing or its locality in Google Maps Embed. It depends on the optional Maps configuration.

## Source archive verification

The ZIP passed its integrity check and a Chromium download matched the source archive checksum. A fresh extraction passed `npm ci`, lint, all 9 unit tests and the production build, including TypeScript checking. A temporary Git repository staged all 118 archive files and ignored local credentials, installed dependencies and build output. Hosted integration requirements are listed above.
