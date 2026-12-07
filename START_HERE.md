# Start here

Extract the ZIP and open the `khara-real-estate` folder. The project root is the folder containing `package.json`. The archive contains source code, artwork, database migrations, tests and documentation.

## How the site works

- The public website provides listings, filters, optional maps, saved properties and comparisons.
- Supabase provides PostgreSQL, account sign-in and private media storage. The public website and owner dashboard read the same inventory. Publishing and updating a listing changes the public website.
- The owner opens `/admin/login` to manage properties, images, inquiries, visits, customers and site content.
- Inquiries, messages and visit requests are saved in the database. An email outbox tracks notifications and sends them when Resend is configured.
- `app/` contains pages and API routes. `components/` and `lib/` contain the interface and application logic. `supabase/` contains configuration and migrations. `public/` contains the assets the website uses. `design-assets/` contains the original architectural images used to prepare those assets. `qa/` contains selected public preview screenshots.

## Run it locally

1. Install Node.js 24 LTS and Docker, then start Docker.
2. Open a terminal in the project folder and run:

   ```sh
   npm ci
   npm run db:start
   npx supabase status -o env
   ```

3. Copy `.env.example` to `.env.local`. Copy the local API URL, anonymous key and service-role key from Supabase into `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` and `SUPABASE_SERVICE_ROLE_KEY`. Keep the app URL at `http://localhost:3000`.
4. Load the 24 fictional listings and start the development server:

   ```sh
   npm run db:seed
   npm run dev
   ```

5. Browse `http://localhost:3000`. Open `/signup` to create a customer account. Local verification and password reset emails appear at `http://127.0.0.1:54324`.
6. To create the owner account, set `ADMIN_EMAIL` and `ADMIN_INITIAL_PASSWORD` in `.env.local`, then run `npm run admin:bootstrap`. Use a unique password of at least 14 characters. Remove the initial password from `.env.local` after setup and sign in at `/admin/login`.

`README.md` covers hosted Supabase, HTTPS deployment and Resend. `OWNER_GUIDE.md` covers listing a property, updating content and managing inquiries. `TEST_REPORT.md` records what was verified.

## Put it on GitHub yourself

### GitHub website

1. Create a new empty repository. Leave the README, license and .gitignore options unchecked.
2. Open **uploading an existing file** in the empty repository. In an existing repository use **Add file → Upload files**.
3. Drag the extracted project folders and files into the upload area. Include the hidden `.gitignore` and `.env.example` files. Upload in batches if needed. Check that GitHub preserves folder paths and places `package.json` at the repository root.
4. Enter a commit message such as `Add Khara Real Estate` and choose **Commit changes**.

### GitHub Desktop

1. Create an empty repository on GitHub and clone it through **File → Clone repository** in GitHub Desktop.
2. Copy the extracted project's contents into the clone folder, including `.gitignore` and `.env.example`. Check that `package.json`, `app/` and `supabase/` are at the root of the clone.
3. Review **Changes**, commit, then select **Push origin**.

### Git commands

Run these from the extracted project root. Replace the repository address with yours.

```sh
git init -b main
git add .
git status --short
git commit -m "Add Khara Real Estate"
git remote add origin https://github.com/YOUR-USERNAME/khara-real-estate.git
git push -u origin main
```

GitHub stores the source code. To publish a working site, deploy it to a Next.js-compatible host and connect hosted Supabase. Add production keys as private environment settings on the host. Keep `.env.local`, passwords, service-role credentials, installed dependencies and live customer data out of your repository.
