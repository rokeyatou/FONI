import fs from 'node:fs';

const source = 'astro-dist';
const destination = 'dist/client';

if (!fs.existsSync(source) || !fs.existsSync(destination)) {
  throw new Error('Astro or Cloudflare build directory is missing.');
}

fs.cpSync(source, destination, {
  recursive: true,
  force: true
});

const pages = [
  'index.html',
  'collections.html',
  'contact.html',
  'feedback.html',
  'our-story.html',
  'saved.html',
  'settings.html',
  'shop.html',
  'sign-in.html',
  'sign-up.html'
];

const missing = pages.filter(
  page => !fs.existsSync(`${destination}/${page}`)
);

if (missing.length) {
  throw new Error(`Missing Astro pages: ${missing.join(', ')}`);
}

console.log(`Successfully merged and verified ${pages.length} Astro pages.`);

const configPath = "dist/server/wrangler.json";
const config = JSON.parse(fs.readFileSync(configPath, "utf8"));
const database = config.d1_databases?.find(db => db.binding === "DB");
if (!database) throw new Error("D1 database binding DB was not found.");
database.migrations_dir = "../../drizzle";
fs.writeFileSync(configPath, JSON.stringify(config, null, 2) + "\n");
console.log("D1 migrations directory configured:", database.migrations_dir);
