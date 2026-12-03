// Rebuilds sitemap.xml from every indexable page (each *.html without a robots
// noindex) and checks the tags Bing grades: a unique meta description of
// DESC_MIN-DESC_MAX characters and a canonical link to the page's clean URL.
//
//   node scripts/sitemap.mjs [--changed-since <commit>]
//
// --changed-since prints, one per line, the URLs of pages added, edited,
// de-indexed or deleted since <commit>, for IndexNow. An unknown or all-zero
// commit means every indexable page.
//
// Exit code 2: page problems found (sitemap.xml is still written).
import { execFileSync, spawnSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";

const ORIGIN = "https://wrightcitysports.org";
const DESC_MIN = 100;
const DESC_MAX = 160;

const git = (...args) => execFileSync("git", args, { encoding: "utf8" }).trim();
const urlFor = (file) =>
  `${ORIGIN}/${encodeURI(file.replace(/(^|\/)index\.html$/, "$1").replace(/\.html$/, ""))}`;
const tags = (html, name) => [...html.matchAll(new RegExp(`<${name}\\b[^>]*>`, "gi"))].map((m) => m[0]);
const attr = (tag, name) => tag?.match(new RegExp(`\\s${name}\\s*=\\s*"([^"]*)"`, "i"))?.[1];
const decode = (s) =>
  s.replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");

const pages = [];
const problems = [];
const descriptionOwner = new Map();
for (const file of git("ls-files", "*.html").split("\n")) {
  const html = readFileSync(file, "utf8");
  const metas = tags(html, "meta");
  const meta = (name) => metas.find((t) => attr(t, "name")?.toLowerCase() === name);
  if (/\bnoindex\b/i.test(attr(meta("robots"), "content") ?? "")) continue;

  const url = urlFor(file);
  const description = decode(attr(meta("description"), "content") ?? "").replace(/\s+/g, " ").trim();
  const canonical = attr(tags(html, "link").find((t) => attr(t, "rel")?.toLowerCase() === "canonical"), "href");
  if (description.length < DESC_MIN || description.length > DESC_MAX)
    problems.push([file, `meta description is ${description.length} characters; write ${DESC_MIN}-${DESC_MAX}`]);
  if (descriptionOwner.has(description))
    problems.push([file, `meta description is the same as ${descriptionOwner.get(description)}`]);
  else descriptionOwner.set(description, file);
  if (canonical !== url) problems.push([file, `canonical link is ${canonical ?? "missing"}; expected ${url}`]);

  // Uncommitted new pages get no <lastmod> until they are committed.
  pages.push({ url, lastmod: git("log", "-1", "--format=%cI", "--", file) });
}
pages.sort((a, b) => (a.url < b.url ? -1 : 1));

const entries = pages.map(({ url, lastmod }) =>
  [`  <url>`, `    <loc>${url.replace(/&/g, "&amp;")}</loc>`, lastmod && `    <lastmod>${lastmod}</lastmod>`, `  </url>`]
    .filter(Boolean)
    .join("\n"),
);
writeFileSync(
  "sitemap.xml",
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries.join("\n")}\n</urlset>\n`,
);

const sinceAt = process.argv.indexOf("--changed-since");
if (sinceAt !== -1) {
  const since = process.argv[sinceAt + 1] ?? "";
  const known = since !== "" && spawnSync("git", ["cat-file", "-e", `${since}^{commit}`]).status === 0;
  const urls = known
    ? git("diff", "--name-only", "--no-renames", since, "HEAD", "--", "*.html").split("\n").filter(Boolean).map(urlFor)
    : pages.map((p) => p.url);
  if (urls.length) console.log(urls.join("\n"));
}

for (const [file, message] of problems)
  console.error(process.env.GITHUB_ACTIONS ? `::error file=${file}::${message}` : `${file}: ${message}`);
if (problems.length) process.exitCode = 2;
