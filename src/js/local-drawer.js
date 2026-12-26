/**
 * Trame247 — Tiroir local (localStorage + IndexedDB, zéro serveur)
 * Gère les préférences, signaux de lecture locaux, export/import JSON et réinitialisation.
 */

import { sanitizeHttpUrl } from "./articles-data.js";

const PREFS_STORAGE_KEY = "trame247_prefs_v1";
const SIGNALS_FALLBACK_KEY = "trame247_signals_fallback_v1";
const IDB_NAME = "trame247_local_db";
const IDB_VERSION = 1;
const IDB_STORE = "profile";
const IDB_KEY = "reading_signals";

const ALLOWED_CATEGORIES = new Set(["all", "habitudes", "nouveautes", "angles-morts"]);
const ALLOWED_LOCALES = new Set(["all", "FR-fr", "CH-BE-CA-fr", "EU-multi", "INTL-en"]);
const ALLOWED_SORT_MODES = new Set(["recommended", "recent", "blindspots"]);

export const DEFAULT_PREFS = Object.freeze({
  category: "all",
  locale: "all",
  sortMode: "recommended",
  calmMode: false,
  groupDuplicates: true,
  editionSeed: 1
});

export function createDefaultSignals() {
  return {
    readIds: [],
    categoryClicks: {
      habitudes: 0,
      nouveautes: 0,
      "angles-morts": 0
    },
    sourceWeights: {},
    topicWeights: {},
    shareCount: 0,
    updatedAt: new Date().toISOString()
  };
}

/**
 * Charge les préférences UI depuis localStorage.
 */
export function loadPreferences() {
  try {
    const raw = window.localStorage.getItem(PREFS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PREFS };
    const parsed = JSON.parse(raw);
    return {
      category:
        typeof parsed.category === "string" && ALLOWED_CATEGORIES.has(parsed.category)
          ? parsed.category
          : DEFAULT_PREFS.category,
      locale:
        typeof parsed.locale === "string" && ALLOWED_LOCALES.has(parsed.locale)
          ? parsed.locale
          : DEFAULT_PREFS.locale,
      sortMode:
        typeof parsed.sortMode === "string" && ALLOWED_SORT_MODES.has(parsed.sortMode)
          ? parsed.sortMode
          : DEFAULT_PREFS.sortMode,
      calmMode: Boolean(parsed.calmMode),
      groupDuplicates:
        typeof parsed.groupDuplicates === "boolean"
          ? parsed.groupDuplicates
          : DEFAULT_PREFS.groupDuplicates,
      editionSeed:
        Number.isInteger(parsed.editionSeed) && parsed.editionSeed > 0
          ? parsed.editionSeed
          : DEFAULT_PREFS.editionSeed
    };
  } catch {
    return { ...DEFAULT_PREFS };
  }
}

export function savePreferences(prefs) {
  try {
    window.localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore les erreurs de quota en navigation privée stricte
  }
}

function openSignalsDb() {
  return new Promise((resolve, reject) => {
    if (!("indexedDB" in window)) {
      reject(new Error("IndexedDB indisponible"));
      return;
    }
    const request = window.indexedDB.open(IDB_NAME, IDB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error("Erreur IndexedDB"));
  });
}

function sanitizeSignals(candidate) {
  const base = createDefaultSignals();
  if (!candidate || typeof candidate !== "object") return base;

  if (Array.isArray(candidate.readIds)) {
    base.readIds = candidate.readIds.filter((id) => typeof id === "string").slice(-300);
  }

  if (candidate.categoryClicks && typeof candidate.categoryClicks === "object") {
    for (const cat of ["habitudes", "nouveautes", "angles-morts"]) {
      const val = Number(candidate.categoryClicks[cat]);
      if (Number.isFinite(val) && val >= 0) {
        base.categoryClicks[cat] = Math.floor(val);
      }
    }
  }

  if (candidate.sourceWeights && typeof candidate.sourceWeights === "object") {
    for (const [k, v] of Object.entries(candidate.sourceWeights)) {
      if (typeof k === "string" && k !== "__proto__" && Number.isFinite(Number(v)) && Number(v) > 0) {
        base.sourceWeights[k] = Math.min(100, Math.floor(Number(v)));
      }
    }
  }

  if (candidate.topicWeights && typeof candidate.topicWeights === "object") {
    for (const [k, v] of Object.entries(candidate.topicWeights)) {
      if (typeof k === "string" && k !== "__proto__" && Number.isFinite(Number(v)) && Number(v) > 0) {
        base.topicWeights[k] = Math.min(100, Math.floor(Number(v)));
      }
    }
  }

  if (Number.isFinite(Number(candidate.shareCount)) && Number(candidate.shareCount) >= 0) {
    base.shareCount = Math.floor(Number(candidate.shareCount));
  }

  if (typeof candidate.updatedAt === "string") {
    base.updatedAt = candidate.updatedAt;
  }

  return base;
}

/**
 * Charge les signaux de lecture depuis IndexedDB (avec repli sur localStorage).
 */
export async function loadSignals() {
  try {
    const db = await openSignalsDb();
    const result = await new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, "readonly");
      const store = tx.objectStore(IDB_STORE);
      const req = store.get(IDB_KEY);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
    db.close();
    if (result) {
      return sanitizeSignals(result);
    }
  } catch {
    // Repli transparent vers localStorage
  }

  try {
    const fallback = window.localStorage.getItem(SIGNALS_FALLBACK_KEY);
    if (fallback) {
      return sanitizeSignals(JSON.parse(fallback));
    }
  } catch {
    // Ignorer
  }
  return createDefaultSignals();
}

/**
 * Enregistre les signaux de lecture dans IndexedDB et le repli localStorage.
 */
export async function saveSignals(signals) {
  const clean = sanitizeSignals({
    ...signals,
    updatedAt: new Date().toISOString()
  });

  try {
    window.localStorage.setItem(SIGNALS_FALLBACK_KEY, JSON.stringify(clean));
  } catch {
    // Ignorer
  }

  try {
    const db = await openSignalsDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, "readwrite");
      const store = tx.objectStore(IDB_STORE);
      const req = store.put(clean, IDB_KEY);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
    db.close();
  } catch {
    // Déjà sauvegardé dans le repli localStorage
  }

  return clean;
}

/**
 * Met à jour les signaux locaux lors de l'ouverture d'un article.
 */
export async function recordArticleRead(signals, article) {
  const next = sanitizeSignals(signals);
  if (!next.readIds.includes(article.id)) {
    next.readIds.push(article.id);
    if (next.readIds.length > 300) {
      next.readIds = next.readIds.slice(-300);
    }
  }
  if (article.category && next.categoryClicks[article.category] !== undefined) {
    next.categoryClicks[article.category] += 1;
  }
  if (article.source) {
    next.sourceWeights[article.source] = (next.sourceWeights[article.source] || 0) + 1;
  }
  for (const topic of article.topics || []) {
    next.topicWeights[topic] = (next.topicWeights[topic] || 0) + 1;
  }
  return saveSignals(next);
}

/**
 * Enregistre un signal léger lors du partage d'un article.
 */
export async function recordArticleShare(signals, article) {
  const next = sanitizeSignals(signals);
  next.shareCount += 1;
  for (const topic of article.topics || []) {
    next.topicWeights[topic] = (next.topicWeights[topic] || 0) + 1;
  }
  return saveSignals(next);
}

/**
 * Exporte l'ensemble du tiroir local en JSON propre.
 */
export function buildProfileExport(prefs, signals) {
  return JSON.stringify(
    {
      app: "Trame247",
      schemaVersion: 1,
      exportedAt: new Date().toISOString(),
      preferences: prefs,
      signals: sanitizeSignals(signals)
    },
    null,
    2
  );
}

/**
 * Valide et importe un fichier JSON de profil exporté.
 */
export async function importProfileData(jsonText) {
  let parsed;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    throw new Error("The selected file is not valid JSON.");
  }

  if (!parsed || typeof parsed !== "object" || !parsed.preferences || !parsed.signals) {
    throw new Error("Unrecognized Trame247 profile format.");
  }

  const nextPrefs = {
    category:
      typeof parsed.preferences.category === "string" &&
      ALLOWED_CATEGORIES.has(parsed.preferences.category)
        ? parsed.preferences.category
        : DEFAULT_PREFS.category,
    locale:
      typeof parsed.preferences.locale === "string" &&
      ALLOWED_LOCALES.has(parsed.preferences.locale)
        ? parsed.preferences.locale
        : DEFAULT_PREFS.locale,
    sortMode:
      typeof parsed.preferences.sortMode === "string" &&
      ALLOWED_SORT_MODES.has(parsed.preferences.sortMode)
        ? parsed.preferences.sortMode
        : DEFAULT_PREFS.sortMode,
    calmMode: Boolean(parsed.preferences.calmMode),
    groupDuplicates:
      typeof parsed.preferences.groupDuplicates === "boolean"
        ? parsed.preferences.groupDuplicates
        : DEFAULT_PREFS.groupDuplicates,
    editionSeed:
      Number.isInteger(parsed.preferences.editionSeed) && parsed.preferences.editionSeed > 0
        ? parsed.preferences.editionSeed
        : DEFAULT_PREFS.editionSeed
  };

  savePreferences(nextPrefs);
  const nextSignals = await saveSignals(parsed.signals);
  return { prefs: nextPrefs, signals: nextSignals };
}

/**
 * Réinitialise intégralement le profil local (localStorage + IndexedDB).
 */
export async function resetLocalProfile() {
  try {
    window.localStorage.removeItem(PREFS_STORAGE_KEY);
    window.localStorage.removeItem(SIGNALS_FALLBACK_KEY);
  } catch {
    // Ignorer
  }

  try {
    const db = await openSignalsDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, "readwrite");
      const store = tx.objectStore(IDB_STORE);
      const req = store.clear();
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
    db.close();
  } catch {
    // Ignorer
  }

  return {
    prefs: { ...DEFAULT_PREFS },
    signals: createDefaultSignals()
  };
}

const SAVED_ARTICLES_KEY = "trame247_saved_articles_v1";
const LAST_VISIT_KEY = "trame247_last_visit_v1";
const MAX_SAVED_ARTICLES = 300;

function sanitizeSavedRecord(raw) {
  if (!raw || typeof raw !== "object") return null;
  if (typeof raw.id !== "string" || typeof raw.url !== "string" || typeof raw.title !== "string") {
    return null;
  }
  const safeUrl = sanitizeHttpUrl(raw.url);
  if (!safeUrl) {
    return null;
  }
  return {
    id: raw.id,
    category: typeof raw.category === "string" && ALLOWED_CATEGORIES.has(raw.category) ? raw.category : "habitudes",
    title: raw.title,
    displayTitle: typeof raw.displayTitle === "string" ? raw.displayTitle : raw.title,
    calmTitle: typeof raw.calmTitle === "string" ? raw.calmTitle : undefined,
    calmFlag: typeof raw.calmFlag === "boolean" ? raw.calmFlag : true,
    excerpt: typeof raw.excerpt === "string" ? raw.excerpt : "",
    summary: typeof raw.summary === "string" ? raw.summary : typeof raw.excerpt === "string" ? raw.excerpt : "",
    source: typeof raw.source === "string" ? raw.source : "External source",
    country: typeof raw.country === "string" ? raw.country : "INTL",
    lang: typeof raw.lang === "string" ? raw.lang : "en",
    language: typeof raw.language === "string" ? raw.language : typeof raw.lang === "string" ? raw.lang : "en",
    localeGroup: typeof raw.localeGroup === "string" ? raw.localeGroup : "INTL-en",
    region: typeof raw.region === "string" ? raw.region : undefined,
    topics: Array.isArray(raw.topics) ? raw.topics.filter((t) => typeof t === "string") : [],
    publishedAt: typeof raw.publishedAt === "string" ? raw.publishedAt : null,
    minutesAgo:
      typeof raw.minutesAgo === "number" && Number.isFinite(raw.minutesAgo) && raw.minutesAgo >= 1
        ? Math.floor(raw.minutesAgo)
        : 30,
    url: safeUrl,
    savedAt: typeof raw.savedAt === "string" ? raw.savedAt : new Date().toISOString()
  };
}

/**
 * Charge les articles sauvegardés (« Read later ») depuis localStorage.
 */
export function loadSavedArticles() {
  try {
    const raw = window.localStorage.getItem(SAVED_ARTICLES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map(sanitizeSavedRecord).filter(Boolean).slice(0, MAX_SAVED_ARTICLES);
  } catch {
    return [];
  }
}

export function saveSavedArticles(list) {
  const clean = Array.isArray(list)
    ? list.map(sanitizeSavedRecord).filter(Boolean).slice(0, MAX_SAVED_ARTICLES)
    : [];
  try {
    window.localStorage.setItem(SAVED_ARTICLES_KEY, JSON.stringify(clean));
  } catch {
    // Ignore les erreurs de quota en navigation privée stricte
  }
  return clean;
}

/**
 * Ajoute ou retire un article de la liste « Read later ».
 */
export function toggleSavedArticle(currentList, article) {
  const existing = Array.isArray(currentList) ? currentList : [];
  const exists = existing.some((item) => item.id === article.id || item.url === article.url);
  if (exists) {
    const next = existing.filter((item) => item.id !== article.id && item.url !== article.url);
    return { saved: false, articles: saveSavedArticles(next) };
  }
  const entry = sanitizeSavedRecord({
    ...article,
    savedAt: new Date().toISOString()
  });
  const next = entry ? [entry, ...existing].slice(0, MAX_SAVED_ARTICLES) : existing;
  return { saved: Boolean(entry), articles: saveSavedArticles(next) };
}

/**
 * Lit l'horodatage de la visite précédente puis met à jour celui de la visite courante.
 */
export function readAndTouchLastVisit() {
  let previousVisitMs = null;
  try {
    const raw = window.localStorage.getItem(LAST_VISIT_KEY);
    if (raw) {
      const parsed = Date.parse(raw);
      if (Number.isFinite(parsed)) {
        previousVisitMs = parsed;
      }
    }
    window.localStorage.setItem(LAST_VISIT_KEY, new Date().toISOString());
  } catch {
    // Ignorer en mode privé strict
  }
  return previousVisitMs;
}

