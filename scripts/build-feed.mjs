#!/usr/bin/env node
/**
 * Trame247 — Script autonome de collecte RSS/Atom et génération statique
 * Aucune dépendance externe, aucun serveur, aucune base de données, aucune API payante.
 *
 * Usage :
 *   node scripts/build-feed.mjs
 *   node scripts/build-feed.mjs --out public/data/articles.json
 */

import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import process from "node:process";

const ROOT_DIR = process.cwd();
const CONFIG_PATH = path.join(ROOT_DIR, "feeds.config.json");
const DEFAULT_OUTPUT_PATH = path.join(ROOT_DIR, "public", "data", "articles.json");
const HARD_MAX_ARTICLES = 300;
const DEFAULT_MAX_PER_FEED = 4;
const DEFAULT_MIN_PER_FEED = 1;
const HARD_MAX_PER_FEED = 20;
const FETCH_TIMEOUT_MS = 12000;
const FETCH_CONCURRENCY = 12;
const MAX_SUMMARY_LENGTH = 240;
const USER_AGENT = "Trame247-FeedBuilder/1.0 (+static-rss-reader; contact: theapplab2026@gmail.com)";

const SENSATIONAL_PATTERNS = [
  /\bchoc\b/i,
  /\bscandale\b/i,
  /\bincroyable\b/i,
  /\bcatastrophe\b/i,
  /\bmiracle\b/i,
  /\bbouleverser\b/i,
  /\bvous n'allez pas croire\b/i,
  /\btout changer\b/i,
  /\bpersonne ne parle\b/i,
  /\bbreaking\b/i,
  /\bshocking\b/i,
  /\byou won't believe\b/i
];

const HTML_ENTITIES = {
  "&amp;": "&",
  "&lt;": "<",
  "&gt;": ">",
  "&quot;": '"',
  "&#39;": "'",
  "&apos;": "'",
  "&nbsp;": " ",
  "&rsquo;": "’",
  "&lsquo;": "‘",
  "&ldquo;": "“",
  "&rdquo;": "”",
  "&laquo;": "«",
  "&raquo;": "»",
  "&ndash;": "–",
  "&mdash;": "—",
  "&hellip;": "…",
  "&euro;": "€",
  "&deg;": "°",
  "&times;": "×",
  "&bull;": "•",
  "&middot;": "·",
  "&copy;": "©",
  "&reg;": "®",
  "&trade;": "™",
  "&frac12;": "½",
  "&frac14;": "¼",
  "&frac34;": "¾",
  "&shy;": "",
  "&zwj;": "",
  "&zwnj;": "",
  "&ensp;": " ",
  "&emsp;": " ",
  "&thinsp;": " ",
  "&eacute;": "é",
  "&Eacute;": "É",
  "&egrave;": "è",
  "&Egrave;": "È",
  "&ecirc;": "ê",
  "&Ecirc;": "Ê",
  "&euml;": "ë",
  "&Euml;": "Ë",
  "&agrave;": "à",
  "&Agrave;": "À",
  "&acirc;": "â",
  "&Acirc;": "Â",
  "&auml;": "ä",
  "&Auml;": "Ä",
  "&ccedil;": "ç",
  "&Ccedil;": "Ç",
  "&ocirc;": "ô",
  "&Ocirc;": "Ô",
  "&ouml;": "ö",
  "&Ouml;": "Ö",
  "&oelig;": "œ",
  "&OElig;": "Œ",
  "&ugrave;": "ù",
  "&Ugrave;": "Ù",
  "&ucirc;": "û",
  "&Ucirc;": "Û",
  "&uuml;": "ü",
  "&Uuml;": "Ü",
  "&icirc;": "î",
  "&Icirc;": "Î",
  "&iuml;": "ï",
  "&Iuml;": "Ï"
};

function decodeEntities(text) {
  return String(text || "")
    .replace(/&#(\d+);/g, (_, dec) => {
      const code = Number(dec);
      return Number.isFinite(code) && code > 0 ? String.fromCodePoint(code) : "";
    })
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => {
      const code = parseInt(hex, 16);
      return Number.isFinite(code) && code > 0 ? String.fromCodePoint(code) : "";
    })
    .replace(/&[a-zA-Z]+;/g, (m) => (m in HTML_ENTITIES ? HTML_ENTITIES[m] : m));
}

function cleanText(raw) {
  if (!raw) return "";
  const withoutCdata = String(raw).replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1");
  // Decode entities BEFORE stripping tags so entity-encoded HTML (&lt;p&gt;, &lt;a...&gt;) is removed cleanly
  const firstDecoded = decodeEntities(withoutCdata);
  const withoutTags = firstDecoded
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ");
  // Second pass handles double-encoded entities (e.g. &amp;amp; -> &amp; -> &)
  const secondDecoded = decodeEntities(withoutTags).replace(/<[^>]+>/g, " ");

  return secondDecoded
    .replace(/\s+/g, " ")
    .trim();
}

function stripSummaryBoilerplate(text) {
  let out = String(text || "").trim();
  if (!out) return "";

  // Handle "Click to expand Image <caption...> © <year> <credit> (City) – <body...>"
  if (/^click\s+to\s+expand\b/i.test(out)) {
    const withDateline = out.match(
      /^click\s+to\s+expand\b[\s\S]{0,280}?(?:©|\(c\))\s*\d{4}[^.(\n]{0,120}(?=\([A-Za-zÀ-ÿ\s.,'-]{2,40}\)\s*[–—-]\s*)/i
    );
    if (withDateline) {
      const rest = out.slice(withDateline[0].length).trim();
      if (rest.length >= 20) out = rest;
    } else {
      const withPeriod = out.match(
        /^click\s+to\s+expand\b[\s\S]{0,280}?(?:©|\(c\))\s*\d{4}[^.\n]{0,120}\.\s+/i
      );
      if (withPeriod) {
        const rest = out.slice(withPeriod[0].length).trim();
        if (rest.length >= 20) out = rest;
      } else {
        const stripped = out.replace(
          /^click\s+to\s+expand\s+(?:image|photo|photograph|picture|figure|graphic|video)?\s*[:\-–—]?\s*/i,
          ""
        ).trim();
        if (stripped.length >= 20) out = stripped;
      }
    }
  }

  // Strip leading caption/credit sentences like "Image: ... . Photo: ... ."
  const creditPrefixRe =
    /^(?:(?:image|photo|photograph|picture|illustration|file\s+photo|photo\s+credit|image\s+credit|image\s+caption|caption|credit|courtesy\s+of|photo\s+by|image\s+by)\s*(?::\s*|\s+))[^.\n]{1,180}\.\s+/i;
  for (let i = 0; i < 4; i += 1) {
    const match = out.match(creditPrefixRe);
    if (!match) break;
    const prefix = match[0];
    // Avoid stripping ordinary prose starting with e.g. "Image quality improved."
    if (!/^(?:image|photo|photograph|picture|illustration|file\s+photo|photo\s+credit|image\s+credit|image\s+caption|caption|credit)\s*:|^courtesy\s+of\b|^(?:photo|image)\s+by\b|^file\s+photo\b/i.test(prefix)) {
      break;
    }
    const rest = out.slice(prefix.length).trim();
    if (rest.length < 20) break;
    out = rest;
  }

  return out;
}

function truncateSummary(text, maxLen = MAX_SUMMARY_LENGTH) {
  const cleaned = stripSummaryBoilerplate(cleanText(text));
  if (cleaned.length <= maxLen) return cleaned;
  const cut = cleaned.slice(0, maxLen - 1);
  const lastSpace = cut.lastIndexOf(" ");
  return `${(lastSpace > 80 ? cut.slice(0, lastSpace) : cut).trim()}…`;
}

function extractTagContent(block, tagNames) {
  for (const tag of tagNames) {
    const regex = new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tag}>`, "i");
    const match = block.match(regex);
    if (match && match[1]) {
      return match[1];
    }
  }
  return "";
}

function extractAtomLink(entryBlock) {
  const linkTags = entryBlock.match(/<link\b[^>]*>/gi) || [];
  for (const tag of linkTags) {
    const relMatch = tag.match(/\brel=["']([^"']+)["']/i);
    const hrefMatch = tag.match(/\bhref=["']([^"']+)["']/i);
    const rel = relMatch ? relMatch[1].toLowerCase() : "alternate";
    if (hrefMatch && (rel === "alternate" || !relMatch)) {
      return decodeEntities(hrefMatch[1].trim());
    }
  }
  return cleanText(extractTagContent(entryBlock, ["link"]));
}

const NON_IMAGE_PATH_RE = /\.(?:mp4|m4v|mov|webm|ogg|ogv|mp3|m4a|wav|aac|flac|m3u8|mpd|pdf|zip)$/i;
const IMAGE_EXT_RE = /\.(?:jpe?g|png|webp|gif|avif)$/i;

function extractXmlAttr(tag, attrName) {
  const regex = new RegExp(`\\b${attrName}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, "i");
  const match = tag.match(regex);
  return match ? decodeEntities((match[1] ?? match[2] ?? "").trim()) : "";
}

function sanitizeImageUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== "string") return null;
  const decoded = decodeEntities(rawUrl.trim());
  if (!decoded) return null;
  try {
    const parsed = new URL(decoded);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

function extractImageUrl(block) {
  const mediaContents = block.match(/<media:content\b[^>]*>/gi) || [];
  for (const tag of mediaContents) {
    const url = sanitizeImageUrl(extractXmlAttr(tag, "url"));
    if (!url) continue;
    const type = extractXmlAttr(tag, "type").toLowerCase();
    const medium = extractXmlAttr(tag, "medium").toLowerCase();
    if (type && !type.startsWith("image/")) continue;
    if (medium && medium !== "image") continue;
    const pathname = new URL(url).pathname;
    if (!type && !medium && NON_IMAGE_PATH_RE.test(pathname)) continue;
    return url;
  }

  const mediaThumbnails = block.match(/<media:thumbnail\b[^>]*>/gi) || [];
  for (const tag of mediaThumbnails) {
    const url = sanitizeImageUrl(extractXmlAttr(tag, "url"));
    if (url) return url;
  }

  const enclosures = block.match(/<enclosure\b[^>]*>/gi) || [];
  for (const tag of enclosures) {
    const url = sanitizeImageUrl(extractXmlAttr(tag, "url"));
    if (!url) continue;
    const type = extractXmlAttr(tag, "type").toLowerCase();
    if (type) {
      if (!type.startsWith("image/")) continue;
    } else if (!IMAGE_EXT_RE.test(new URL(url).pathname)) {
      continue;
    }
    return url;
  }

  return null;
}

function normalizeUrlForDedup(rawUrl) {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }
    const cleanParams = new URLSearchParams();
    for (const [k, v] of parsed.searchParams.entries()) {
      if (!/^utm_/i.test(k) && !["fbclid", "gclid", "mc_cid", "mc_eid"].includes(k.toLowerCase())) {
        cleanParams.set(k, v);
      }
    }
    parsed.search = cleanParams.toString();
    parsed.hash = "";
    return parsed.toString();
  } catch {
    return null;
  }
}

function getCanonicalDedupKey(rawUrl) {
  const normalized = normalizeUrlForDedup(rawUrl);
  if (!normalized) return String(rawUrl || "").trim().toLowerCase();
  try {
    const parsed = new URL(normalized);
    parsed.hostname = parsed.hostname.toLowerCase().replace(/^www\./, "");
    if (parsed.pathname.length > 1 && parsed.pathname.endsWith("/")) {
      parsed.pathname = parsed.pathname.slice(0, -1);
    }
    return parsed.toString();
  } catch {
    return normalized;
  }
}

function normalizeTitleForDedup(title) {
  return String(title || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function computeCalmSignals(title) {
  let score = 0;

  if (/[!?]{2,}/.test(title)) {
    score += 28;
  }

  const words = title.split(/\s+/);
  const uppercaseWords = words.filter((w) => w.length >= 3 && w === w.toUpperCase() && /[A-Z]/.test(w));
  if (uppercaseWords.length >= 1) {
    score += Math.min(36, uppercaseWords.length * 14);
  }

  for (const pattern of SENSATIONAL_PATTERNS) {
    if (pattern.test(title)) {
      score += 24;
    }
  }

  score = Math.min(100, score);
  const isCalm = score < 25;

  if (isCalm) {
    return { calmMode: true, calmScore: score };
  }

  let calmTitle = title
    .replace(/^(CHOC|INCROYABLE|SCANDALE CACHÉ|URGENT|ALERTE|BREAKING)\s*:\s*/i, "")
    .replace(/[!?]{2,}/g, ".")
    .replace(/\b([A-ZÀ-Ÿ]{4,})\b/g, (m) => m.charAt(0) + m.slice(1).toLowerCase())
    .trim();
  if (calmTitle.endsWith(".")) {
    calmTitle = calmTitle.slice(0, -1);
  }

  return {
    calmMode: false,
    calmScore: score,
    calmTitle: calmTitle || title
  };
}

function buildStableId(category, url, title) {
  const prefix = category
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z]/g, "")
    .slice(0, 3) || "art";

  const hash = crypto
    .createHash("sha256")
    .update(`${url}|${title}`)
    .digest("hex")
    .slice(0, 12);

  return `${prefix}-${hash}`;
}

function tryParseTimestamp(rawDate) {
  let cleaned = cleanText(rawDate);
  if (!cleaned) return null;

  // Normalize "YYYY-MM-DD HH:MM:SS" into ISO-like string
  if (/^\d{4}-\d{2}-\d{2}\s+\d{2}:\d{2}(:\d{2})?$/.test(cleaned)) {
    cleaned = `${cleaned.replace(/\s+/, "T")}Z`;
  } else if (/^\d{4}\/\d{2}\/\d{2}/.test(cleaned)) {
    cleaned = cleaned.replace(/^(\d{4})\/(\d{2})\/(\d{2})/, "$1-$2-$3");
  }

  // Normalize common timezone tokens that Date.parse can reject in some environments
  cleaned = cleaned.replace(/\bCET\b/i, "+0100").replace(/\bCEST\b/i, "+0200");

  const parsed = Date.parse(cleaned);
  if (!Number.isFinite(parsed)) {
    return null;
  }

  // Prevent future-skewed feed dates from squatting above real-time stories
  const now = Date.now();
  return new Date(Math.min(parsed, now)).toISOString();
}

function parseDateIso(rawDate, fallbackBaseMs, itemIndex = 0) {
  const explicit = tryParseTimestamp(rawDate);
  if (explicit) {
    return explicit;
  }

  // When an item lacks any date (e.g. minimal RDF feeds like Nikkei Asia),
  // stagger from a conservative baseline (6h+ old) rather than "just now".
  const base = Number.isFinite(fallbackBaseMs)
    ? fallbackBaseMs
    : Date.now() - 6 * 60 * 60 * 1000;
  const staggered = Math.min(base - itemIndex * 25 * 60 * 1000, Date.now() - 60 * 60 * 1000);
  return new Date(staggered).toISOString();
}

function extractFeedBaselineMs(xmlText, lastModifiedHeader) {
  // Strip items/entries first so we only read feed/channel-level date metadata
  const headerXml = xmlText.split(/<(?:item|entry)\b/i)[0] || "";
  const channelDate = tryParseTimestamp(
    extractTagContent(headerXml, ["lastBuildDate", "pubDate", "dc:date", "updated"])
  );
  if (channelDate) {
    return Date.parse(channelDate);
  }
  if (lastModifiedHeader) {
    const headerMs = Date.parse(lastModifiedHeader);
    if (Number.isFinite(headerMs)) {
      return Math.min(headerMs, Date.now());
    }
  }
  return Date.now() - 6 * 60 * 60 * 1000;
}

function parseFeedXml(xmlText, feedMeta, lastModifiedHeader = null) {
  const items = [];
  const fallbackBaseMs = extractFeedBaselineMs(xmlText, lastModifiedHeader);

  // RSS 2.0 / RSS 1.0 (<item>...</item>)
  const rssMatches = xmlText.match(/<item\b[\s\S]*?<\/item>/gi) || [];
  rssMatches.forEach((block, idx) => {
    const title = cleanText(extractTagContent(block, ["title"]));
    const rawLink = cleanText(extractTagContent(block, ["link", "guid"]));
    const url = normalizeUrlForDedup(rawLink);
    if (!title || !url) return;

    const summary = truncateSummary(
      extractTagContent(block, ["description", "content:encoded", "summary"])
    );
    const publishedAt = parseDateIso(
      extractTagContent(block, ["pubDate", "dc:date", "dc:created", "dcterms:created", "dcterms:modified", "published", "updated"]),
      fallbackBaseMs,
      idx
    );

    const calm = computeCalmSignals(title);
    const imageUrl = extractImageUrl(block);

    items.push({
      id: buildStableId(feedMeta.category, url, title),
      title,
      summary,
      url,
      source: feedMeta.source,
      publishedAt,
      category: feedMeta.category,
      country: feedMeta.country,
      language: feedMeta.language,
      ...(feedMeta.region ? { region: feedMeta.region } : {}),
      ...(feedMeta.topic ? { topics: [feedMeta.topic] } : {}),
      ...(imageUrl ? { imageUrl } : {}),
      ...calm
    });
  });

  if (items.length > 0) {
    return items;
  }

  // Atom 1.0 (<entry>...</entry>)
  const atomMatches = xmlText.match(/<entry\b[\s\S]*?<\/entry>/gi) || [];
  atomMatches.forEach((block, idx) => {
    const title = cleanText(extractTagContent(block, ["title"]));
    const rawLink = extractAtomLink(block);
    const url = normalizeUrlForDedup(rawLink);
    if (!title || !url) return;

    const summary = truncateSummary(
      extractTagContent(block, ["summary", "content"])
    );
    const publishedAt = parseDateIso(
      extractTagContent(block, ["published", "updated", "dc:date"]),
      fallbackBaseMs,
      idx
    );

    const calm = computeCalmSignals(title);
    const imageUrl = extractImageUrl(block);

    items.push({
      id: buildStableId(feedMeta.category, url, title),
      title,
      summary,
      url,
      source: feedMeta.source,
      publishedAt,
      category: feedMeta.category,
      country: feedMeta.country,
      language: feedMeta.language,
      ...(feedMeta.region ? { region: feedMeta.region } : {}),
      ...(feedMeta.topic ? { topics: [feedMeta.topic] } : {}),
      ...(imageUrl ? { imageUrl } : {}),
      ...calm
    });
  });

  return items;
}

async function fetchFeed(feedMeta, maxPerFeed) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

  try {
    const response = await fetch(feedMeta.url, {
      signal: controller.signal,
      headers: {
        "User-Agent": USER_AGENT,
        Accept: "application/rss+xml, application/atom+xml, application/xml, text/xml;q=0.9"
      }
    });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    const lastModified = response.headers.get("last-modified");
    const xmlText = await response.text();
    const parsed = parseFeedXml(xmlText, feedMeta, lastModified);
    parsed.sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));
    return parsed.slice(0, maxPerFeed);
  } finally {
    clearTimeout(timer);
  }
}

function parseOutputArg() {
  const outIndex = process.argv.indexOf("--out");
  if (outIndex !== -1 && process.argv[outIndex + 1]) {
    return path.resolve(ROOT_DIR, process.argv[outIndex + 1]);
  }
  return DEFAULT_OUTPUT_PATH;
}

async function fetchFeedsInBatches(feeds, maxPerFeed) {
  const allResults = [];
  for (let i = 0; i < feeds.length; i += FETCH_CONCURRENCY) {
    const batch = feeds.slice(i, i + FETCH_CONCURRENCY);
    const batchResults = await Promise.allSettled(
      batch.map((feed) => fetchFeed(feed, maxPerFeed))
    );
    allResults.push(...batchResults);
  }
  return allResults;
}

async function main() {
  const configRaw = await fs.readFile(CONFIG_PATH, "utf-8");
  const config = JSON.parse(configRaw);
  const feeds = Array.isArray(config.feeds) ? config.feeds : [];
  const cap = Math.min(
    HARD_MAX_ARTICLES,
    Number.isInteger(config.maxArticles) && config.maxArticles > 0
      ? config.maxArticles
      : HARD_MAX_ARTICLES
  );
  const maxPerFeed = Math.min(
    HARD_MAX_PER_FEED,
    Number.isInteger(config.maxPerFeed) && config.maxPerFeed > 0
      ? config.maxPerFeed
      : DEFAULT_MAX_PER_FEED
  );

  const minPerFeed = Math.min(
    maxPerFeed,
    Number.isInteger(config.minPerFeed) && config.minPerFeed >= 0
      ? config.minPerFeed
      : DEFAULT_MIN_PER_FEED
  );

  const results = await fetchFeedsInBatches(feeds, maxPerFeed);

  const feedBuckets = [];
  let succeededFeeds = 0;
  const ignoredFeeds = [];

  results.forEach((res, idx) => {
    const feed = feeds[idx];
    if (res.status === "fulfilled" && res.value.length > 0) {
      succeededFeeds += 1;
      feedBuckets.push({ feed, items: res.value });
      console.log(`[OK] ${feed.source} (${feed.category}) : ${res.value.length} articles retenus`);
    } else if (res.status === "fulfilled") {
      ignoredFeeds.push({ source: feed.source, url: feed.url, reason: "0 article valide" });
      console.warn(`[IGNORÉ] ${feed.source} (${feed.url}) : 0 article valide`);
    } else {
      const reason = res.reason?.message || String(res.reason);
      ignoredFeeds.push({ source: feed.source, url: feed.url, reason });
      console.warn(`[IGNORÉ] ${feed.source} (${feed.url}) : ${reason}`);
    }
  });

  if (feedBuckets.length === 0) {
    console.warn("Aucun article collecté (réseau indisponible ou flux inaccessibles). Sortie inchangée.");
    return;
  }

  // Passe 1 : garantir au moins minPerFeed article(s) par flux actif (triés par fraîcheur)
  feedBuckets.sort(
    (a, b) => Date.parse(b.items[0].publishedAt) - Date.parse(a.items[0].publishedAt)
  );

  const seenUrls = new Set();
  const seenTitles = new Set();
  const selected = [];
  const remainingPool = [];

  const tryAccept = (article) => {
    const normUrl = getCanonicalDedupKey(article.url);
    const normTitle = normalizeTitleForDedup(article.title);
    if (seenUrls.has(normUrl) || (normTitle && seenTitles.has(normTitle))) {
      return false;
    }
    seenUrls.add(normUrl);
    if (normTitle) seenTitles.add(normTitle);
    selected.push(article);
    return true;
  };

  for (const bucket of feedBuckets) {
    let taken = 0;
    for (const item of bucket.items) {
      if (taken < minPerFeed && selected.length < cap) {
        if (tryAccept(item)) {
          taken += 1;
        }
      } else {
        remainingPool.push(item);
      }
    }
  }

  // Passe 2 : compléter jusqu'au plafond (300) avec équilibre des catégories (2:1:1)
  if (selected.length < cap && remainingPool.length > 0) {
    const queues = {
      Habitudes: [],
      "Nouveautés": [],
      "Angles morts": []
    };

    remainingPool.sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));
    for (const item of remainingPool) {
      if (queues[item.category]) {
        queues[item.category].push(item);
      } else {
        queues.Habitudes.push(item);
      }
    }

    const cycle = ["Habitudes", "Nouveautés", "Habitudes", "Angles morts"];
    let madeProgress = true;
    while (selected.length < cap && madeProgress) {
      madeProgress = false;
      for (const cat of cycle) {
        if (selected.length >= cap) break;
        const queue = queues[cat];
        while (queue.length > 0) {
          const candidate = queue.shift();
          if (tryAccept(candidate)) {
            madeProgress = true;
            break;
          }
        }
      }
    }
  }

  // Tri final par fraîcheur décroissante
  selected.sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));
  const uniqueArticles = selected.slice(0, cap);

  // Éviter la répétition d'une même imageUrl sur plusieurs cartes distinctes
  const seenImages = new Set();
  for (const article of uniqueArticles) {
    if (!article.imageUrl) continue;
    const imgKey = getCanonicalDedupKey(article.imageUrl);
    if (seenImages.has(imgKey)) {
      delete article.imageUrl;
    } else {
      seenImages.add(imgKey);
    }
  }

  const outputPath = parseOutputArg();
  await fs.mkdir(path.dirname(outputPath), { recursive: true });

  const payload = {
    generatedAt: new Date().toISOString(),
    maxArticles: cap,
    totalArticles: uniqueArticles.length,
    articles: uniqueArticles
  };

  await fs.writeFile(outputPath, `${JSON.stringify(payload, null, 2)}\n`, "utf-8");
  const catSummary = uniqueArticles.reduce((acc, a) => {
    acc[a.category] = (acc[a.category] || 0) + 1;
    return acc;
  }, {});
  const representedSources = new Set(uniqueArticles.map((a) => a.source)).size;
  console.log(
    `Terminé : ${uniqueArticles.length} articles écrits dans ${path.relative(ROOT_DIR, outputPath)} ` +
      `(${succeededFeeds} flux réussis / ${ignoredFeeds.length} ignorés sur ${feeds.length}, ` +
      `${representedSources} sources représentées, min ${minPerFeed} / max ${maxPerFeed} par flux).`
  );
  console.log(`Répartition catégories : ${JSON.stringify(catSummary)}`);
}

main().catch((err) => {
  console.error("Erreur lors de la génération du flux :", err);
  process.exitCode = 1;
});
