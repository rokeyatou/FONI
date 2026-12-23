# FONI Brand — Source code handover

**Original website:** https://foni-brand.captivatingcycle8.chatgpt.site  
**Published version:** 20 (23 December 2026)  
**Source commit:** 3b840fdbc8aeeb1148f28825789a87b0ef69e7ad

This ZIP contains the actual published project's complete tracked source tree, not a recreation or an Astro conversion. All original tracked files have been preserved unchanged. This handover guide is the only added file.

## 1. Open the project on your laptop

1. Extract the ZIP to a folder you can edit.
2. Install Node.js (22.13 or newer; a supported Node LTS release that meets that minimum), Git and Visual Studio Code. Python 3 is optional for the quick preview and page-generation script.
3. Open the extracted `FONI-Brand` folder in VS Code. Open **Terminal → New Terminal**. Run the commands below from this folder where `package.json` is located.

```sh
node --version
npm --version
git --version
```

## 2. Quick storefront preview (no Node dependencies)

If you only need to see and inspect the existing public-facing design, run:

```sh
python -m http.server 8000 --bind 127.0.0.1 --directory public
```

On Windows, if `python` is not recognized, use `py` instead. On macOS/Linux, you may need `python3`.

Open http://127.0.0.1:8000 in your browser. All existing pages, images, films, client-side filters, saved items, settings, size/colour choices and cart UI are available. This static preview does **not** run the order API, save orders to a database or enable the protected admin dashboard. Do not submit real customer details in local tests.

Stop the preview with Ctrl+C.

## 3. Full local project (frontend and backend)

The existing website is a static HTML/CSS/JavaScript storefront with a Vinext/Vite and Cloudflare Workers backend using D1 (SQLite-compatible) and Drizzle migrations. It is **not** yet Astro, Express or PostgreSQL.

Install the exact dependencies from the committed lockfile:

```sh
npm run install:ci
```

An internet connection to the package registry is required. The installed dependencies are generated locally and intentionally not bundled in the ZIP.

Build the project:

```sh
npm run build
```

This generates the ignored build directory and local Worker configuration (`dist/server/wrangler.json`). Then initialize a **fresh local database**, running the four original migrations in this order, once only:

```sh
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0000_volatile_imperial_guard.sql
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0001_amazing_the_professor.sql
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0002_bizarre_hellcat.sql
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0003_new_starjammers.sql
```

Start the development server:

```sh
npm run dev
```

Open the localhost address printed by the terminal (normally http://localhost:5173). Use the URL shown if the port is different. To preview the compiled Worker instead, stop the dev server and run `npm start`. Keep local servers on loopback and do not expose them to the public.

A fresh local DB is separate from live D1. Local order records do not appear on the published website. The real admin dashboard depends on the existing hosting platform's verified ChatGPT identity, an explicit owner allowlist and a second password. The host-provided login is not portable as-is: the portable mock user is not the real owner, and the built preview does not simulate that sign-in. Keep the protected admin routes closed until you have implemented trustworthy authentication for your replacement hosting; never accept client-supplied identity headers in production. The included order and backup tests exercise the admin logic with synthetic identities and an isolated SQLite database.

## 4. Project structure

| Path | Purpose |
| --- | --- |
| `public/index.html` | Home page |
| `public/collections.html` | Collections and product browsing |
| `public/our-story.html` | Brand story |
| `public/contact.html` | Contact, FAQs and refund policy |
| `public/feedback.html` | Feedback |
| `public/saved.html` | Saved collections |
| `public/settings.html` | Page themes and text size |
| `public/shop.html`, `sign-in.html`, `sign-up.html` | Retained legacy or planned page files; main navigation remains unchanged |
| `public/style.css` | Complete existing storefront styling and responsive layouts |
| `public/store.js` | Catalogue, colour/size selection per item, bag, checkout, order request and email/WhatsApp drafts |
| `public/site.js` | Page behavior, lookbook, settings, and contact/feedback form actions |
| `public/assets/` | All existing product photographs, FONI logo and 10 lookbook MP4s |
| `public/favicon.svg` | Existing favicon |
| `public/admin-orders.js`, `admin-orders.css`, `admin-backup.js`, `backup-crypto.js` | Admin interface and encrypted backup tooling |
| `worker/` | Original order API, pricing/catalogue validation, secure admin routes, password management, backup and Worker entry point |
| `db/`, `drizzle/` | Schema and original database migrations |
| `scripts/build-pages.py` | Shared page-shell generator; regenerates public page files and cache versions |
| `scripts/build-catalogue.cjs` | Generates the backend catalogue from the storefront source |
| `scripts/test-*.cjs`, `scripts/test-backup.mjs` | Automated tests, using local/isolated sample data |
| `app/`, `components/`, `hooks/`, `lib/`, `vendor/` | Original framework and supporting source |
| `package.json`, `package-lock.json`, `vite.config.ts`, `.openai/hosting.json` | Exact dependency and hosting/build configuration |
| `README.md` | Original technical documentation, including local development and encrypted backups |

All original tracked files are included, including files not currently linked from the main navigation. The logo, the product colors, the original layout and the current prices are unchanged.

## 5. Run tests

After installing dependencies:

```sh
node scripts/test-store.cjs
node scripts/test-contact.cjs
node scripts/test-orders.cjs
node scripts/test-backup.mjs
```

These checks do not place live orders, send WhatsApp/email messages, collect payments or alter the live database.

If you change shared navigation or page-generation templates, run `python scripts/build-pages.py` (or `python3` / `py` as appropriate). If you change products, variants or prices in `public/store.js`, run `node scripts/build-catalogue.cjs` and the tests to keep the server-side catalogue in sync.

## 6. Put this exact code in your own GitHub repository

Create a new empty **private** repository in your own GitHub account first. This ZIP has no prior Git metadata, so it will not automatically push to the original hosting repository.

Run:

```sh
git init -b main
git add .
git commit -m "Import original FONI Brand version 20"
git remote add origin https://github.com/YOUR-USERNAME/YOUR-REPOSITORY.git
git push -u origin main
```

Replace the example repository URL with your actual new repository URL. The .gitignore already excludes local credentials, node_modules, local database state and build output. Keep your replacement repository private while configuring production hosting and authentication.

## 7. Converting to Astro — recommended migration order

1. Commit this unmodified source as your baseline; create a separate migration branch.
2. Set up a new Astro project and retain the original images, lookbook videos, CSS and JavaScript. Migrate HTML page shells to Astro layouts/pages one at a time while preserving DOM IDs, classes, dialogue elements and JS entry points. Preserve relative asset URLs or adjust them consistently.
3. Integrate server-side order routes and the validated catalogue. The current Worker uses D1 and Drizzle; an Astro host must support the appropriate server runtime/database or communicate with a separately deployed API. A static-only Astro build cannot handle private orders, trusted authentication or database writes.
4. Migrate authentication deliberately before going live. Replace the platform-owned identity mechanism with a trusted server-verified auth provider/session. Do not trust identity headers from arbitrary requests. Preserve owner authorization, password hashing, session checks, CSRF protections and rate limits; test access denial and backups.
5. Set up your new production database and a backup/restore plan. Use the current encrypted backup/recovery process from the protected admin dashboard to transfer order data separately; reconcile and test before migrating. Do not commit decrypted customer records or any secrets.
6. Configure your own production hosting and domain only after storefront, orders, security, and backup tests pass. The existing `.openai/hosting.json` is included only to preserve the original source/build contract; do not republish or reuse the old project identity for the replacement host. Replace hosting configuration when you are ready.

## 8. What this ZIP does not contain

- Live order/customer database, security records, passwords or password hashes, authentication sessions, backup passphrases, environment secrets or deployment credentials.
- Git history or access tokens; only the complete snapshot of tracked source files.
- Installed `node_modules`, build artifacts or temporary local state. These are restored/generated from the original package lock and scripts.
- The hosting platform's private identity service or infrastructure.
- A live payment gateway. The current website requests orders and lets customers send the saved order summary through WhatsApp or email manually; Wave Gambia, APS and card choices are preferences awaiting merchant integration. No payment is captured by the existing website.

Nothing in this export changes, removes or republishes the live website. Read the original README for further technical details.
