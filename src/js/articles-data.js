/**
 * Trame247 — Chargement et normalisation du flux d'actualités statique (/data/articles.json)
 * Aucun jeu de données fictif ni lien de démonstration n'est utilisé.
 */

export const MAX_ARTICLES_PER_REFRESH = 300;

export const CATEGORY_LABELS = Object.freeze({
  all: "All stories",
  habitudes: "Habits",
  nouveautes: "Emerging",
  "angles-morts": "Blind spots"
});

const VITE_BASE_URL =
  typeof import.meta !== "undefined" && import.meta.env && typeof import.meta.env.BASE_URL === "string"
    ? import.meta.env.BASE_URL
    : "/";
export const DEFAULT_ARTICLES_JSON_URL = `${
  VITE_BASE_URL.endsWith("/") ? VITE_BASE_URL : `${VITE_BASE_URL}/`
}data/articles.json`;

function normalizeCategory(rawCategory) {
  const val = String(rawCategory || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();

  if (val === "nouveautes" || val === "nouveaute") return "nouveautes";
  if (val === "angles-morts" || val === "angles morts" || val === "angle mort") {
    return "angles-morts";
  }
  return "habitudes";
}

function deriveLocaleGroup(country, lang, explicitGroup) {
  if (typeof explicitGroup === "string" && explicitGroup.trim()) {
    return explicitGroup.trim();
  }
  const c = String(country || "FR").toUpperCase();
  const l = String(lang || "fr").toLowerCase();

  if (c === "FR" && l === "fr") return "FR-fr";
  if (["CH", "BE", "CA"].includes(c) && l === "fr") return "CH-BE-CA-fr";
  if (["EU", "DE", "IT", "ES", "NL", "DK", "SE", "NO", "PL", "PT", "AT", "IE", "FI"].includes(c)) {
    return "EU-multi";
  }
  if (l === "en") return "INTL-en";
  return "EU-multi";
}

function computeMinutesAgo(publishedAt, fallbackMinutes) {
  if (typeof fallbackMinutes === "number" && Number.isFinite(fallbackMinutes) && fallbackMinutes >= 0) {
    return Math.max(1, Math.floor(fallbackMinutes));
  }
  if (publishedAt) {
    const parsedMs = typeof publishedAt === "number" ? publishedAt : Date.parse(String(publishedAt));
    if (Number.isFinite(parsedMs)) {
      const diffMinutes = Math.round((Date.now() - parsedMs) / 60000);
      return Math.max(1, diffMinutes);
    }
  }
  return 30;
}

export function isPlaceholderExampleUrl(rawUrl) {
  try {
    const hostname = new URL(String(rawUrl || "").trim()).hostname.toLowerCase();
    return /^(?:www\.)?example\.(?:org|com|net)$/.test(hostname);
  } catch {
    return false;
  }
}

export function sanitizeHttpUrl(rawUrl) {
  try {
    const parsed = new URL(String(rawUrl || "").trim());
    if (
      (parsed.protocol === "http:" || parsed.protocol === "https:") &&
      !isPlaceholderExampleUrl(parsed.toString())
    ) {
      return parsed.toString();
    }
  } catch {
    // URL invalide ignorée
  }
  return null;
}

const FALLBACK_CANONICAL_URL = "https://trame247.com/";

export function getCanonicalSiteUrl() {
  if (typeof document !== "undefined") {
    const link = document.querySelector('link[rel="canonical"]');
    const safeCanonical = link ? sanitizeHttpUrl(link.getAttribute("href") || link.href) : null;
    if (safeCanonical) {
      return safeCanonical;
    }
  }
  if (typeof window !== "undefined" && window.location?.origin) {
    const safeLoc = sanitizeHttpUrl(`${window.location.origin}${window.location.pathname || "/"}`);
    if (safeLoc) {
      return safeLoc;
    }
  }
  return FALLBACK_CANONICAL_URL;
}

/**
 * Normalise un article issu d'un fichier JSON externe au format interne de Trame247.
 */
export function normalizeArticleRecord(raw, index = 0) {
  if (!raw || typeof raw !== "object") return null;

  const title = typeof raw.title === "string" ? raw.title.trim() : "";
  const safeUrl = sanitizeHttpUrl(raw.url);
  if (!title || !safeUrl) return null;

  const summary =
    typeof raw.summary === "string"
      ? raw.summary.trim()
      : typeof raw.excerpt === "string"
        ? raw.excerpt.trim()
        : "";

  const country = String(raw.country || "FR").trim().toUpperCase() || "FR";
  const lang = String(raw.language || raw.lang || "fr").trim().toLowerCase() || "fr";
  const category = normalizeCategory(raw.category);

  // Gestion souple de l'indicateur Mode Calme (boolean, chaîne ou objet)
  let calmTitle = typeof raw.calmTitle === "string" ? raw.calmTitle.trim() : undefined;
  let calmFlag = true;

  if (typeof raw.calmMode === "boolean") {
    calmFlag = raw.calmMode;
  } else if (typeof raw.calmMode === "string") {
    const flag = raw.calmMode.toLowerCase().trim();
    calmFlag = !(flag === "sensational" || flag === "clickbait" || flag === "false" || flag === "noisy");
  } else if (raw.calmMode && typeof raw.calmMode === "object") {
    if (typeof raw.calmMode.calmTitle === "string" && raw.calmMode.calmTitle.trim()) {
      calmTitle = raw.calmMode.calmTitle.trim();
    }
    if (raw.calmMode.isClickbait === true || raw.calmMode.sensational === true || raw.calmMode.calm === false) {
      calmFlag = false;
    }
  }

  if (raw.isClickbait === true || raw.sensational === true) {
    calmFlag = false;
  }

  const rawImageCandidate =
    typeof raw.imageUrl === "string"
      ? raw.imageUrl
      : typeof raw.image === "string"
        ? raw.image
        : typeof raw.thumbnail === "string"
          ? raw.thumbnail
          : typeof raw.thumbnailUrl === "string"
            ? raw.thumbnailUrl
            : raw.enclosure &&
                typeof raw.enclosure === "object" &&
                typeof raw.enclosure.url === "string" &&
                String(raw.enclosure.type || "").startsWith("image/")
              ? raw.enclosure.url
              : raw.media &&
                  typeof raw.media === "object" &&
                  typeof raw.media.url === "string"
                ? raw.media.url
                : null;
  const safeImageUrl = rawImageCandidate ? sanitizeHttpUrl(rawImageCandidate) : null;

  return {
    id: String(raw.id || `ext-${index + 1}`),
    category,
    title,
    calmTitle,
    calmFlag,
    excerpt: summary,
    summary,
    source: typeof raw.source === "string" && raw.source.trim() ? raw.source.trim() : "External source",
    country,
    lang,
    language: lang,
    region: typeof raw.region === "string" && raw.region.trim() ? raw.region.trim() : undefined,
    localeGroup: deriveLocaleGroup(country, lang, raw.localeGroup),
    topics: Array.isArray(raw.topics)
      ? raw.topics.filter((t) => typeof t === "string" && t.trim()).map((t) => t.trim())
      : [],
    publishedAt: raw.publishedAt || null,
    minutesAgo: computeMinutesAgo(raw.publishedAt, raw.minutesAgo),
    clusterHint: typeof raw.clusterHint === "string" ? raw.clusterHint : undefined,
    ...(safeImageUrl ? { imageUrl: safeImageUrl } : {}),
    url: safeUrl
  };
}

/**
 * Charge les articles depuis un fichier JSON statique externe (ex. /data/articles.json).
 * En cas d'échec, retourne un état "unavailable" explicite sans aucun fallback fictif.
 */
export async function loadArticlesFeed({
  url = DEFAULT_ARTICLES_JSON_URL,
  maxItems = MAX_ARTICLES_PER_REFRESH
} = {}) {
  const cappedMax = Math.min(Math.max(1, maxItems), MAX_ARTICLES_PER_REFRESH);
  let lastError = "Feed file unavailable";

  try {
    const response = await fetch(url, { cache: "no-store" });
    if (!response.ok) {
      lastError = `HTTP ${response.status}`;
    } else {
      const contentType = response.headers.get("content-type") || "";
      if (contentType.includes("text/html")) {
        lastError = "Unexpected HTML response for feed JSON";
      } else {
        const payload = await response.json();
        const rawList = Array.isArray(payload)
          ? payload
          : Array.isArray(payload?.articles)
            ? payload.articles
            : [];

        const normalized = [];
        for (let i = 0; i < rawList.length && normalized.length < cappedMax; i++) {
          const item = normalizeArticleRecord(rawList[i], i);
          if (item && !isPlaceholderExampleUrl(item.url)) {
            normalized.push(item);
          }
        }

        if (normalized.length > 0) {
          return {
            articles: normalized,
            generatedAt: typeof payload?.generatedAt === "string" ? payload.generatedAt : null,
            sourceType: "external",
            url,
            error: null
          };
        }
        lastError = "Feed JSON contained no valid articles";
      }
    }
  } catch (err) {
    lastError = err instanceof Error ? err.message : "Network or parse error";
  }

  return {
    articles: [],
    generatedAt: null,
    sourceType: "unavailable",
    url,
    error: lastError
  };
}
