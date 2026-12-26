#!/usr/bin/env node
/**
 * Trame247 — Mise à jour automatique de <lastmod> dans public/sitemap.xml
 * 100 % Node.js standard (aucune dépendance externe, aucun coût, aucun serveur).
 */

import fs from "node:fs/promises";
import path from "node:path";
import process from "node:process";

const ROOT_DIR = process.cwd();
const SITEMAP_PATH = path.join(ROOT_DIR, "public", "sitemap.xml");
const ARTICLES_PATH = path.join(ROOT_DIR, "public", "data", "articles.json");

function formatUtcDate(date) {
  return date.toISOString().slice(0, 10);
}

async function resolveLastmodDate() {
  try {
    const raw = await fs.readFile(ARTICLES_PATH, "utf8");
    const parsed = JSON.parse(raw);
    if (typeof parsed?.generatedAt === "string") {
      const ts = Date.parse(parsed.generatedAt);
      if (Number.isFinite(ts)) {
        return formatUtcDate(new Date(ts));
      }
    }
  } catch {
    // Repli sur la date UTC courante si articles.json est absent ou illisible
  }
  return formatUtcDate(new Date());
}

async function main() {
  const xml = await fs.readFile(SITEMAP_PATH, "utf8");
  if (!/<loc>[^<]+<\/loc>/.test(xml)) {
    throw new Error("Canonical <loc> tag missing in public/sitemap.xml");
  }

  const lastmod = await resolveLastmodDate();
  let updatedXml;

  if (/<lastmod>[^<]*<\/lastmod>/.test(xml)) {
    updatedXml = xml.replace(
      /<lastmod>[^<]*<\/lastmod>/g,
      `<lastmod>${lastmod}</lastmod>`
    );
  } else {
    updatedXml = xml.replace(
      /(<loc>[^<]+<\/loc>\r?\n)/,
      `$1    <lastmod>${lastmod}</lastmod>\n`
    );
  }

  if (updatedXml !== xml) {
    await fs.writeFile(SITEMAP_PATH, updatedXml, "utf8");
    console.log(`Updated public/sitemap.xml <lastmod> to ${lastmod}`);
  } else {
    console.log(`public/sitemap.xml <lastmod> already up to date (${lastmod})`);
  }
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exitCode = 1;
});
