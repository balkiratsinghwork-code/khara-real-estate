# Khara Real Estate

## Product

An English-language residential and commercial real estate marketplace for Punjab and North India. Prices use INR, including lakh and crore. The site uses a restrained champagne-gold, charcoal and ivory visual system with editorial typography and architectural photography. Fictional inventory is labeled and restricted to the development seed.

## Public website

- A cinematic homepage with editable hero, property search, real category and location counts, featured properties, business content, testimonials and journal entries.
- Searchable listings at `/properties`, `/buy`, `/rent` and `/commercial` with URL filters, sorting, paging and responsive grid and list views. Location and journal routes expose published records.
- Property details include a gallery, specifications, availability, documents and optional maps and tour links. Exact addresses can be private. Property area is normalized only when the conversion standard is known.
- Guests can save and compare listings, use the EMI estimator and submit inquiries, visit requests and contact messages. Availability governs whether a listing can accept new leads.

## Customer accounts

Real authentication at `/login`, `/signup`, `/forgot-password` and `/reset-password`. Customers can manage their own profile, wishlist, inquiries and visits. Guest wishlists merge on sign-in. The site maintains customer ownership in PostgreSQL and keeps private administration notes separate.

## Owner dashboard

Direct entry at `/admin/login`. Role and session checks gate administration pages and actions, with a second factor required after TOTP enrollment. The owner can control property content, price, publication and availability, manage media and taxonomy, review and reply to customer requests, schedule or change submitted visits, manage accounts, update the business and journal content, and inspect analytics and audit history.

## Persistence and integrations

PostgreSQL stores authoritative inventory, requests, customer access, website settings and the transactional email outbox. Contact and property requests persist before an email attempt. Retries use stable request keys and provider idempotency keys. Supabase Auth handles verification and recovery. Production media is private in Supabase Storage, with access served according to publication and administrator permissions.

## Acceptance checks

- Public users see published inventory and supported filters and can submit valid guest requests.
- A verified customer can sign in, save property and see only their own records.
- An administrator can create, upload, publish, edit and archive a property and manage customer requests. Customers and anonymous requests cannot gain administrator permissions.
- Leads persist if email delivery is unconfigured or fails. A configured owner can inspect delivery state.
- The responsive interface has no horizontal overflow on tested widths and responds to reduced-motion preferences.
- Lint, strict type checking, automated tests and the production build pass. Setup documentation identifies which production services still require owner configuration.
