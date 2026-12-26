/**
 * Trame247 — Point d'entrée principal (100 % JavaScript pur côté client)
 */

import {
  CATEGORY_LABELS,
  getCanonicalSiteUrl,
  loadArticlesFeed,
  MAX_ARTICLES_PER_REFRESH
} from "./articles-data.js";
import { renderAdSlotPlaceholder } from "./ads-config.js";
import {
  applyCalmMode,
  filterByLocale,
  filterByQuery,
  groupDuplicateArticles,
  rankArticles,
  selectEssentialRead
} from "./local-ai.js";
import {
  buildProfileExport,
  importProfileData,
  loadPreferences,
  loadSavedArticles,
  loadSignals,
  readAndTouchLastVisit,
  recordArticleRead,
  recordArticleShare,
  resetLocalProfile,
  savePreferences,
  toggleSavedArticle
} from "./local-drawer.js";
import {
  createDailyGamesController,
  getTwoHourEditionWindow
} from "./daily-games.js";
import {
  createArticleCard,
  renderDrawerSavedList,
  renderDrawerStats,
  renderEssentialRead
} from "./ui.js";

const BATCH_SIZE = 18;

const state = {
  prefs: loadPreferences(),
  signals: null,
  savedArticles: loadSavedArticles(),
  savedOnly: false,
  previousVisitMs: null,
  sourceStatsMap: new Map(),
  kbdIndex: -1,
  query: "",
  rawArticles: [],
  feedUnavailable: false,
  feedErrorMessage: "",
  editionKey: "",
  editionGeneratedAt: null,
  lastEssentialSpotlight: null,
  filteredArticles: [],
  renderedCount: 0,
  calmedCount: 0,
  clusteredCount: 0
};

// Références DOM
const els = {
  navButtons: Array.from(document.querySelectorAll(".nav-link, .mobile-cat-btn")),
  brandReset: document.getElementById("brand-reset"),
  searchInput: document.getElementById("search-input"),
  searchClear: document.getElementById("search-clear"),
  localeSelect: document.getElementById("locale-select"),
  sortSelect: document.getElementById("sort-select"),
  calmToggle: document.getElementById("calm-toggle"),
  clusterToggle: document.getElementById("cluster-toggle"),
  savedToggle: document.getElementById("saved-toggle"),
  feedSummary: document.getElementById("feed-summary"),
  editionTransparency: document.getElementById("edition-transparency"),
  kbdHintBtn: document.getElementById("kbd-hint-btn"),
  kbdHintNote: document.getElementById("kbd-hint-note"),
  copyDigestBtn: document.getElementById("copy-digest-btn"),
  gamesToggleBtn: document.getElementById("games-toggle-btn"),
  gamesPanel: document.getElementById("games-panel"),
  shareSiteBtn: document.getElementById("share-site-btn"),
  essentialRead: document.getElementById("essential-read"),
  newsGrid: document.getElementById("news-grid"),
  emptyState: document.getElementById("empty-state"),
  emptyTitle: document.querySelector("#empty-state .empty-title"),
  emptyDesc: document.querySelector("#empty-state .empty-desc"),
  resetFiltersBtn: document.getElementById("reset-filters-btn"),
  scrollSentinel: document.getElementById("scroll-sentinel"),
  scrollStatus: document.getElementById("scroll-status"),
  loadMoreBtn: document.getElementById("load-more-btn"),
  renewCapBtn: document.getElementById("renew-cap-btn"),
  // Tiroir local
  openDrawerBtn: document.getElementById("open-drawer-btn"),
  closeDrawerBtn: document.getElementById("close-drawer-btn"),
  drawerBackdrop: document.getElementById("drawer-backdrop"),
  localDrawer: document.getElementById("local-drawer"),
  drawerStats: document.getElementById("drawer-stats"),
  drawerSavedList: document.getElementById("drawer-saved-list"),
  drawerCalmCheckbox: document.getElementById("drawer-calm-checkbox"),
  drawerClusterCheckbox: document.getElementById("drawer-cluster-checkbox"),
  exportProfileBtn: document.getElementById("export-profile-btn"),
  importProfileInput: document.getElementById("import-profile-input"),
  importFeedback: document.getElementById("import-feedback"),
  resetProfileBtn: document.getElementById("reset-profile-btn"),
  resetConfirmArea: document.getElementById("reset-confirm-area"),
  resetConfirmPrompt: document.getElementById("reset-confirm-prompt"),
  confirmResetBtn: document.getElementById("confirm-reset-btn"),
  cancelResetBtn: document.getElementById("cancel-reset-btn"),
  openAboutBtn: document.getElementById("open-about-btn"),
  closeAboutBtn: document.getElementById("close-about-btn"),
  aboutBackdrop: document.getElementById("about-backdrop"),
  aboutModal: document.getElementById("about-modal"),
  openLegalBtn: document.getElementById("open-legal-btn"),
  closeLegalBtn: document.getElementById("close-legal-btn"),
  legalBackdrop: document.getElementById("legal-backdrop"),
  legalModal: document.getElementById("legal-modal"),
  scrollNav: document.getElementById("scroll-nav"),
  scrollTopBtn: document.getElementById("scroll-top-btn"),
  scrollBottomBtn: document.getElementById("scroll-bottom-btn"),
  toast: document.getElementById("toast")
};

const gamesController = createDailyGamesController({
  panelEl: els.gamesPanel,
  triggerBtn: els.gamesToggleBtn,
  onOpenArticle: (article) => handleOpenArticle(article),
  onCopyText: (text) => copyToClipboard(text)
});

function deriveEditionKey(feed) {
  const ts = feed?.generatedAt || "";
  const seed = state.prefs.editionSeed || 1;
  const leadId = feed?.articles?.[0]?.id || "";
  return `${ts}|${seed}|${leadId}`;
}

let toastTimer = null;
let digestCopiedTimer = null;

function showToast(message) {
  els.toast.textContent = message;
  els.toast.hidden = false;
  if (toastTimer) {
    window.clearTimeout(toastTimer);
  }
  toastTimer = window.setTimeout(() => {
    els.toast.hidden = true;
  }, 2600);
}

function buildSourceStatsMap(articles) {
  const map = new Map();
  for (const item of articles || []) {
    if (!item.source) continue;
    let entry = map.get(item.source);
    if (!entry) {
      entry = {
        count: 0,
        categories: new Set(),
        region: item.region || "",
        locales: new Set()
      };
      map.set(item.source, entry);
    }
    entry.count += 1;
    if (item.category) entry.categories.add(item.category);
    if (!entry.region && item.region) entry.region = item.region;
    if (item.country && item.lang) {
      entry.locales.add(`${item.country} (${item.lang.toUpperCase()})`);
    }
  }

  const normalized = new Map();
  for (const [source, entry] of map.entries()) {
    normalized.set(source, {
      count: entry.count,
      categories: [...entry.categories],
      region: entry.region || "Global",
      locales: [...entry.locales]
    });
  }
  return normalized;
}

function isArticleSaved(article) {
  if (!article) return false;
  return state.savedArticles.some((item) => item.id === article.id || item.url === article.url);
}

function isArticleNew(article) {
  if (!state.previousVisitMs || !article?.publishedAt) return false;
  const pubMs = Date.parse(article.publishedAt);
  return Number.isFinite(pubMs) && pubMs > state.previousVisitMs;
}

function syncSavedControls() {
  if (els.savedToggle) {
    els.savedToggle.textContent = `Saved (${state.savedArticles.length})`;
    els.savedToggle.classList.toggle("is-active", state.savedOnly);
    els.savedToggle.setAttribute("aria-pressed", String(state.savedOnly));
  }
  if (els.drawerSavedList) {
    renderDrawerSavedList(els.drawerSavedList, state.savedArticles, {
      onOpenArticle: handleOpenArticle,
      onRemoveSaved: handleToggleSave
    });
  }
}

function syncControlsFromPrefs() {
  for (const btn of els.navButtons) {
    const isMatch = btn.dataset.category === state.prefs.category;
    btn.classList.toggle("is-active", isMatch);
    btn.setAttribute("aria-current", isMatch ? "page" : "false");
  }

  els.localeSelect.value = state.prefs.locale;
  els.sortSelect.value = state.prefs.sortMode;

  els.calmToggle.classList.toggle("is-active", state.prefs.calmMode);
  els.calmToggle.setAttribute("aria-pressed", String(state.prefs.calmMode));
  els.drawerCalmCheckbox.checked = state.prefs.calmMode;

  els.clusterToggle.classList.toggle("is-active", state.prefs.groupDuplicates);
  els.clusterToggle.setAttribute("aria-pressed", String(state.prefs.groupDuplicates));
  els.drawerClusterCheckbox.checked = state.prefs.groupDuplicates;

  syncSavedControls();

  if (state.signals) {
    renderDrawerStats(els.drawerStats, state.signals, state.prefs);
  }
}

function spreadVisualVariety(articles, lookahead = 24) {
  if (!Array.isArray(articles) || articles.length <= 2) return articles;
  const remaining = articles.slice();
  const result = [];
  const normSource = (a) => String(a?.source || "").trim().toLowerCase();
  const normImage = (a) => String(a?.imageUrl || "").trim().toLowerCase();

  while (remaining.length > 0) {
    const windowSize = Math.min(remaining.length, lookahead);
    const wideSources = new Set(result.slice(-8).map(normSource).filter(Boolean));
    const rowSources = new Set(result.slice(-4).map(normSource).filter(Boolean));
    const lastSource = result.length > 0 ? normSource(result[result.length - 1]) : "";
    const wideImages = new Set(result.slice(-16).map(normImage).filter(Boolean));
    const lastImage = result.length > 0 ? normImage(result[result.length - 1]) : "";

    let pickIdx = -1;
    // Prefer earliest item avoiding repeated publisher across adjacent 4-col rows and repeated cover images
    for (let i = 0; i < windowSize; i += 1) {
      const s = normSource(remaining[i]);
      const img = normImage(remaining[i]);
      if ((!s || !wideSources.has(s)) && (!img || !wideImages.has(img))) {
        pickIdx = i;
        break;
      }
    }
    // Fallback 1: avoid repeated publisher within the same 4-col row
    if (pickIdx === -1) {
      for (let i = 0; i < windowSize; i += 1) {
        const s = normSource(remaining[i]);
        const img = normImage(remaining[i]);
        if ((!s || !rowSources.has(s)) && (!img || img !== lastImage)) {
          pickIdx = i;
          break;
        }
      }
    }
    // Fallback 2: avoid immediately adjacent publisher or cover photo
    if (pickIdx === -1) {
      for (let i = 0; i < windowSize; i += 1) {
        const s = normSource(remaining[i]);
        const img = normImage(remaining[i]);
        if ((!s || s !== lastSource) && (!img || img !== lastImage)) {
          pickIdx = i;
          break;
        }
      }
    }
    if (pickIdx === -1) pickIdx = 0;
    result.push(remaining.splice(pickIdx, 1)[0]);
  }
  return result;
}

function recomputeFeed() {
  const sourcePool = state.savedOnly ? state.savedArticles : state.rawArticles;

  // 1. Mode Calme (anti-clickbait local)
  const calmResult = applyCalmMode(sourcePool, state.prefs.calmMode);
  state.calmedCount = calmResult.calmedCount;

  // 2. Filtre par catégorie
  let list =
    state.prefs.category === "all"
      ? calmResult.articles
      : calmResult.articles.filter((a) => a.category === state.prefs.category);

  // 3. Filtre pays / langue
  list = filterByLocale(list, state.prefs.locale);

  // 4. Recherche instantanée
  list = filterByQuery(list, state.query);

  // Encart éditorial « Essential read » (convergence multi-sources sur les articles actifs)
  const essentialSpotlight = selectEssentialRead(list);
  state.lastEssentialSpotlight = essentialSpotlight;
  const readSet = new Set(state.signals?.readIds || []);
  renderEssentialRead(els.essentialRead, essentialSpotlight, {
    isRead: Boolean(essentialSpotlight && readSet.has(essentialSpotlight.article.id)),
    isSaved: Boolean(essentialSpotlight && isArticleSaved(essentialSpotlight.article)),
    isNew: Boolean(essentialSpotlight && isArticleNew(essentialSpotlight.article)),
    onOpenArticle: handleOpenArticle,
    onShareArticle: handleShareArticle,
    onToggleSave: handleToggleSave
  });

  // 5. Regroupement des doublons côté navigateur
  const clustered = groupDuplicateArticles(list, state.prefs.groupDuplicates);
  state.clusteredCount = clustered.clusteredCount;

  const convergenceMap = new Map();
  for (const item of clustered.articles) {
    convergenceMap.set(item.id, 1 + (item.duplicates?.length || 0));
  }
  gamesController.updatePools(list, state.rawArticles, convergenceMap, state.editionKey);

  // 6. Tri prédictif local (ou chronologique / angles morts)
  const ranked = rankArticles(clustered.articles, state.signals, state.prefs.sortMode);

  // Respect strict du plafond de 300 articles par renouvellement + espacement visuel
  state.filteredArticles = spreadVisualVariety(ranked.slice(0, MAX_ARTICLES_PER_REFRESH));
  state.renderedCount = 0;
  state.kbdIndex = -1;

  els.newsGrid.textContent = "";
  renderNextBatch();
  updateFeedSummary();
}

function formatEditionAgeLabel(isoString) {
  if (!isoString) return "Local edition";
  const parsedMs = Date.parse(isoString);
  if (!Number.isFinite(parsedMs)) return "Static edition";
  const diffMin = Math.max(0, Math.floor((Date.now() - parsedMs) / 60000));
  const ageText =
    diffMin < 60
      ? `${diffMin}m ago`
      : diffMin < 1440
        ? `${Math.floor(diffMin / 60)}h ago`
        : `${Math.floor(diffMin / 1440)}d ago`;
  const utcClock = new Date(parsedMs).toISOString().slice(11, 16);
  return `Updated ${ageText} (${utcClock} UTC)`;
}

function updateFeedSummary() {
  if (state.feedUnavailable && !state.savedOnly) {
    els.feedSummary.textContent = "Feed edition temporarily unavailable";
    if (els.editionTransparency) {
      els.editionTransparency.textContent = state.feedErrorMessage
        ? `Could not load ./data/articles.json (${state.feedErrorMessage})`
        : "Could not load ./data/articles.json";
    }
    return;
  }

  const total = state.filteredArticles.length;
  const catLabel = state.savedOnly
    ? "Saved"
    : CATEGORY_LABELS[state.prefs.category] || "All stories";
  const parts = [`${catLabel} · ${total} article${total === 1 ? "" : "s"}`];

  if (state.prefs.groupDuplicates && state.clusteredCount > 0) {
    parts.push(`${state.clusteredCount} duplicate${state.clusteredCount === 1 ? "" : "s"} grouped`);
  }
  if (state.prefs.calmMode && state.calmedCount > 0) {
    parts.push(`Calm Mode active (${state.calmedCount} headline${state.calmedCount === 1 ? "" : "s"} softened)`);
  }

  els.feedSummary.textContent = parts.join(" · ");

  if (els.editionTransparency) {
    const editionSourcesCount = state.sourceStatsMap.size;
    const viewSourcesCount = new Set(
      state.filteredArticles.map((a) => a.source).filter(Boolean)
    ).size;
    const sourceText =
      editionSourcesCount === 0
        ? ""
        : viewSourcesCount > 0 && viewSourcesCount !== editionSourcesCount
          ? `${viewSourcesCount}/${editionSourcesCount} sources in view`
          : `${editionSourcesCount} sources in edition`;
    const windowInfo = getTwoHourEditionWindow();
    const transparencyParts = [
      formatEditionAgeLabel(state.editionGeneratedAt),
      windowInfo.label
    ];
    if (sourceText) {
      transparencyParts.push(sourceText);
    }
    els.editionTransparency.textContent = transparencyParts.join(" · ");
  }
}

function renderNextBatch() {
  const total = state.filteredArticles.length;
  if (total === 0) {
    if (state.feedUnavailable && !state.savedOnly) {
      if (els.emptyTitle) {
        els.emptyTitle.textContent = "Feed edition temporarily unavailable.";
      }
      if (els.emptyDesc) {
        els.emptyDesc.textContent =
          "The latest static edition (./data/articles.json) could not be loaded. Check that the site is deployed from dist/ and try again.";
      }
      els.resetFiltersBtn.textContent = "Retry loading feed";
    } else {
      if (els.emptyTitle) {
        els.emptyTitle.textContent = "No articles match these filters.";
      }
      if (els.emptyDesc) {
        els.emptyDesc.textContent =
          "Try broadening the region, adjusting a filter, or clearing your search.";
      }
      els.resetFiltersBtn.textContent = "Show all stories";
    }
    els.emptyState.hidden = false;
    els.loadMoreBtn.hidden = true;
    els.renewCapBtn.hidden = true;
    els.scrollStatus.textContent = "";
    syncScrollNavState();
    return;
  }

  els.emptyState.hidden = true;
  const nextLimit = Math.min(state.renderedCount + BATCH_SIZE, total);
  const readSet = new Set(state.signals?.readIds || []);
  const fragment = document.createDocumentFragment();

  for (let i = state.renderedCount; i < nextLimit; i++) {
    const article = state.filteredArticles[i];
    const card = createArticleCard(article, {
      isRead: readSet.has(article.id),
      isSaved: isArticleSaved(article),
      isNew: isArticleNew(article),
      calmMode: Boolean(state.prefs.calmMode),
      sourceInfo: state.sourceStatsMap.get(article.source) || null,
      onOpenArticle: handleOpenArticle,
      onShareArticle: handleShareArticle,
      onToggleSave: handleToggleSave
    });
    fragment.appendChild(card);

    // Emplacement publicitaire futur désactivé en V1 (retourne null)
    const adNode = renderAdSlotPlaceholder(i);
    if (adNode) {
      fragment.appendChild(adNode);
    }
  }

  els.newsGrid.appendChild(fragment);
  state.renderedCount = nextLimit;

  const hasMore = state.renderedCount < total;
  els.loadMoreBtn.hidden = !hasMore;
  els.renewCapBtn.hidden = hasMore || total < MAX_ARTICLES_PER_REFRESH;

  els.scrollStatus.textContent = hasMore
    ? `Showing ${state.renderedCount} of ${total}`
    : `Showing ${total} (${MAX_ARTICLES_PER_REFRESH} articles max per edition)`;
  syncScrollNavState();
}

function syncScrollNavState() {
  if (!els.scrollTopBtn || !els.scrollBottomBtn) return;
  if (els.scrollNav) {
    const overlayOpen =
      (els.localDrawer && !els.localDrawer.hidden) ||
      (els.aboutModal && !els.aboutModal.hidden) ||
      (els.legalModal && !els.legalModal.hidden);
    els.scrollNav.hidden = Boolean(overlayOpen);
  }
  const scrollTop = window.scrollY || document.documentElement.scrollTop || 0;
  const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
  els.scrollTopBtn.disabled = scrollTop < 80;
  els.scrollBottomBtn.disabled = maxScroll - scrollTop < 80;
}

function scrollPageToEdge(direction) {
  const reducedMotion =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const behavior = reducedMotion ? "auto" : "smooth";
  if (direction === "top") {
    window.scrollTo({ top: 0, behavior });
  } else {
    window.scrollTo({ top: document.documentElement.scrollHeight, behavior });
  }
}

async function handleOpenArticle(article) {
  state.signals = await recordArticleRead(state.signals, article);
  const card = els.newsGrid.querySelector(`[data-article-id="${CSS.escape(article.id)}"]`);
  if (card) {
    card.classList.add("is-read");
  }
  if (els.essentialRead && els.essentialRead.dataset.articleId === article.id) {
    els.essentialRead.classList.add("is-read");
  }
  renderDrawerStats(els.drawerStats, state.signals, state.prefs);
}

function handleToggleSave(article) {
  const result = toggleSavedArticle(state.savedArticles, article);
  state.savedArticles = result.articles;
  syncSavedControls();

  if (state.savedOnly) {
    recomputeFeed();
  } else {
    const title = article.displayTitle || article.title;
    const selector = `[data-article-id="${CSS.escape(article.id)}"] .card-save-btn`;
    for (const btn of document.querySelectorAll(selector)) {
      btn.classList.toggle("is-saved", result.saved);
      btn.setAttribute("aria-pressed", String(result.saved));
      btn.setAttribute(
        "aria-label",
        result.saved ? `Remove ${title} from saved articles` : `Save ${title} for later`
      );
      btn.textContent = result.saved ? "Saved" : "Save";
    }
  }

  showToast(result.saved ? "Saved for later." : "Removed from saved.");
}

function moveKeyboardSelection(delta) {
  let cards = Array.from(els.newsGrid.querySelectorAll(".news-card"));
  if (delta > 0 && state.kbdIndex >= cards.length - 1 && state.renderedCount < state.filteredArticles.length) {
    renderNextBatch();
    cards = Array.from(els.newsGrid.querySelectorAll(".news-card"));
  }
  if (cards.length === 0) return;

  const prev = cards[state.kbdIndex];
  if (prev) {
    prev.classList.remove("is-kbd-selected");
  }

  let nextIndex;
  if (state.kbdIndex === -1) {
    nextIndex = delta > 0 ? 0 : cards.length - 1;
  } else {
    nextIndex = Math.max(0, Math.min(cards.length - 1, state.kbdIndex + delta));
  }

  state.kbdIndex = nextIndex;
  const target = cards[nextIndex];
  target.classList.add("is-kbd-selected");
  const titleLink = target.querySelector(".card-title-link");
  if (titleLink) {
    titleLink.focus({ preventScroll: true });
  }
  target.scrollIntoView({ block: "nearest", behavior: "smooth" });
}

async function copyToClipboard(text) {
  if (navigator.clipboard && window.isSecureContext) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.opacity = "0";
  document.body.appendChild(textarea);
  textarea.select();
  document.execCommand("copy");
  document.body.removeChild(textarea);
}

async function handleShareArticle(article) {
  const title = article.displayTitle || article.title;
  const sharePayload = {
    title,
    text: `${title} — ${article.source}`,
    url: article.url
  };

  let shared = false;
  if (typeof navigator.share === "function") {
    try {
      await navigator.share(sharePayload);
      shared = true;
    } catch (err) {
      if (err && err.name === "AbortError") {
        return;
      }
    }
  }

  if (!shared) {
    try {
      await copyToClipboard(article.url);
      showToast("Link copied to clipboard.");
    } catch {
      showToast("Could not copy the link automatically.");
    }
  }

  state.signals = await recordArticleShare(state.signals, article);
  renderDrawerStats(els.drawerStats, state.signals, state.prefs);
}

async function handleShareSite() {
  const siteUrl = getCanonicalSiteUrl();
  const shareMessage = `Check out Trame247 — news without the noise, sorted locally. No account, no tracking: ${siteUrl}`;
  const sharePayload = {
    title: "Trame247 — Calm news from three angles",
    text: "Check out Trame247 — news without the noise, sorted locally. No account, no tracking:",
    url: siteUrl
  };

  let shared = false;
  if (typeof navigator.share === "function") {
    try {
      await navigator.share(sharePayload);
      shared = true;
    } catch (err) {
      if (err && err.name === "AbortError") {
        return;
      }
    }
  }

  if (!shared) {
    try {
      await copyToClipboard(shareMessage);
      showToast("Site link copied to clipboard.");
    } catch {
      showToast("Could not copy the site link automatically.");
    }
  } else {
    showToast("Thanks for sharing Trame247.");
  }
}

async function handleCopyDigest() {
  const windowInfo = getTwoHourEditionWindow();
  const editionSourcesCount = state.sourceStatsMap.size;
  const lines = [
    `Trame247 — ${windowInfo.label}`,
    `Edition: ${editionSourcesCount} sources · ${state.rawArticles.length} articles`
  ];

  const spotlight = state.lastEssentialSpotlight;
  if (spotlight && spotlight.article) {
    const headline = spotlight.article.displayTitle || spotlight.article.title;
    const prefix =
      spotlight.isConvergent && spotlight.sourceCount >= 2
        ? `Essential read (${spotlight.sourceCount} converging sources)`
        : `Essential read (${spotlight.article.source})`;
    lines.push(`${prefix}: ${headline}`);
    lines.push(`Read: ${spotlight.article.url}`);
  }

  const gameSummary = gamesController.getSummary();
  if (gameSummary?.score && gameSummary.score.played > 0) {
    lines.push(
      `Daily games: Score ${gameSummary.score.correct}/${gameSummary.score.played} · Streak ${gameSummary.score.streak}`
    );
  }

  lines.push(getCanonicalSiteUrl());

  try {
    await copyToClipboard(lines.join("\n"));
    if (els.copyDigestBtn) {
      els.copyDigestBtn.textContent = "Copied";
      els.copyDigestBtn.classList.add("is-copied");
      if (digestCopiedTimer) window.clearTimeout(digestCopiedTimer);
      digestCopiedTimer = window.setTimeout(() => {
        els.copyDigestBtn.textContent = "Copy digest";
        els.copyDigestBtn.classList.remove("is-copied");
      }, 1800);
    }
    showToast("Edition digest copied to clipboard.");
  } catch {
    showToast("Could not copy the edition digest automatically.");
  }
}

function applyFeedResult(feed) {
  state.rawArticles = feed.articles;
  state.feedUnavailable = feed.sourceType === "unavailable";
  state.feedErrorMessage = feed.error || "";
  state.editionGeneratedAt = feed.generatedAt || null;
  state.editionKey = deriveEditionKey(feed);
  state.sourceStatsMap = buildSourceStatsMap(state.rawArticles);
}

async function renewEdition() {
  state.prefs.editionSeed += 1;
  savePreferences(state.prefs);
  const feed = await loadArticlesFeed({
    maxItems: MAX_ARTICLES_PER_REFRESH,
    editionSeed: state.prefs.editionSeed
  });
  applyFeedResult(feed);
  recomputeFeed();
  window.scrollTo({ top: 0, behavior: "smooth" });
  if (state.feedUnavailable) {
    showToast("Feed edition is still unavailable.");
  } else {
    showToast(`Edition #${state.prefs.editionSeed} loaded (${state.rawArticles.length} articles max).`);
  }
}

// Gestion du tiroir local
function openDrawer() {
  renderDrawerStats(els.drawerStats, state.signals, state.prefs);
  syncSavedControls();
  els.importFeedback.textContent = "";
  els.resetConfirmPrompt.hidden = true;
  els.resetConfirmArea.hidden = false;
  els.drawerBackdrop.hidden = false;
  els.localDrawer.hidden = false;
  syncScrollNavState();
  els.closeDrawerBtn.focus();
}

function closeDrawer() {
  els.localDrawer.hidden = true;
  els.drawerBackdrop.hidden = true;
  syncScrollNavState();
  els.openDrawerBtn.focus();
}

function openAboutModal() {
  els.aboutBackdrop.hidden = false;
  els.aboutModal.hidden = false;
  syncScrollNavState();
  els.closeAboutBtn.focus();
}

function closeAboutModal() {
  els.aboutModal.hidden = true;
  els.aboutBackdrop.hidden = true;
  syncScrollNavState();
  els.openAboutBtn.focus();
}

function openLegalModal() {
  els.legalBackdrop.hidden = false;
  els.legalModal.hidden = false;
  syncScrollNavState();
  els.closeLegalBtn.focus();
}

function closeLegalModal() {
  els.legalModal.hidden = true;
  els.legalBackdrop.hidden = true;
  syncScrollNavState();
  els.openLegalBtn.focus();
}

function setupInfiniteScroll() {
  if (!("IntersectionObserver" in window)) {
    return;
  }
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting && state.renderedCount < state.filteredArticles.length) {
          renderNextBatch();
        }
      }
    },
    { rootMargin: "240px 0px" }
  );
  observer.observe(els.scrollSentinel);
}

function bindEvents() {
  // Navigation par catégorie (1 clic)
  for (const btn of els.navButtons) {
    btn.addEventListener("click", () => {
      state.prefs.category = btn.dataset.category || "all";
      savePreferences(state.prefs);
      syncControlsFromPrefs();
      recomputeFeed();
    });
  }

  els.brandReset.addEventListener("click", (e) => {
    e.preventDefault();
    state.prefs.category = "all";
    state.savedOnly = false;
    state.query = "";
    els.searchInput.value = "";
    els.searchClear.hidden = true;
    savePreferences(state.prefs);
    syncControlsFromPrefs();
    recomputeFeed();
  });

  // Recherche instantanée
  els.searchInput.addEventListener("input", () => {
    state.query = els.searchInput.value.trim();
    els.searchClear.hidden = state.query.length === 0;
    recomputeFeed();
  });

  els.searchClear.addEventListener("click", () => {
    state.query = "";
    els.searchInput.value = "";
    els.searchClear.hidden = true;
    recomputeFeed();
    els.searchInput.focus();
  });

  // Pays / langue & tri
  els.localeSelect.addEventListener("change", () => {
    state.prefs.locale = els.localeSelect.value;
    savePreferences(state.prefs);
    recomputeFeed();
  });

  els.sortSelect.addEventListener("change", () => {
    state.prefs.sortMode = els.sortSelect.value;
    savePreferences(state.prefs);
    recomputeFeed();
  });

  // Mode Calme & Doublons (synchronisés barre outils + tiroir)
  const setCalmMode = (enabled) => {
    state.prefs.calmMode = enabled;
    savePreferences(state.prefs);
    syncControlsFromPrefs();
    recomputeFeed();
  };

  const setGroupDuplicates = (enabled) => {
    state.prefs.groupDuplicates = enabled;
    savePreferences(state.prefs);
    syncControlsFromPrefs();
    recomputeFeed();
  };

  els.calmToggle.addEventListener("click", () => setCalmMode(!state.prefs.calmMode));
  els.drawerCalmCheckbox.addEventListener("change", () => setCalmMode(els.drawerCalmCheckbox.checked));

  els.clusterToggle.addEventListener("click", () =>
    setGroupDuplicates(!state.prefs.groupDuplicates)
  );
  els.drawerClusterCheckbox.addEventListener("change", () =>
    setGroupDuplicates(els.drawerClusterCheckbox.checked)
  );

  if (els.savedToggle) {
    els.savedToggle.addEventListener("click", () => {
      state.savedOnly = !state.savedOnly;
      syncSavedControls();
      recomputeFeed();
    });
  }

  els.resetFiltersBtn.addEventListener("click", () => {
    if (state.feedUnavailable && !state.savedOnly) {
      renewEdition();
      return;
    }
    state.prefs.category = "all";
    state.prefs.locale = "all";
    state.savedOnly = false;
    state.query = "";
    els.searchInput.value = "";
    els.searchClear.hidden = true;
    savePreferences(state.prefs);
    syncControlsFromPrefs();
    recomputeFeed();
  });

  els.loadMoreBtn.addEventListener("click", renderNextBatch);
  if (els.copyDigestBtn) {
    els.copyDigestBtn.addEventListener("click", handleCopyDigest);
  }
  if (els.kbdHintBtn && els.kbdHintNote) {
    els.kbdHintBtn.addEventListener("click", () => {
      const nextShow = els.kbdHintNote.hidden;
      els.kbdHintNote.hidden = !nextShow;
      els.kbdHintBtn.setAttribute("aria-expanded", String(nextShow));
    });
  }
  if (els.gamesToggleBtn) {
    els.gamesToggleBtn.addEventListener("click", () => {
      gamesController.toggle();
    });
  }
  els.shareSiteBtn.addEventListener("click", handleShareSite);
  els.renewCapBtn.addEventListener("click", renewEdition);
  if (els.scrollTopBtn) {
    els.scrollTopBtn.addEventListener("click", () => scrollPageToEdge("top"));
  }
  if (els.scrollBottomBtn) {
    els.scrollBottomBtn.addEventListener("click", () => scrollPageToEdge("bottom"));
  }
  window.addEventListener("scroll", syncScrollNavState, { passive: true });
  window.addEventListener("resize", syncScrollNavState, { passive: true });

  // Tiroir local & modale About/Privacy
  els.openDrawerBtn.addEventListener("click", openDrawer);
  els.closeDrawerBtn.addEventListener("click", closeDrawer);
  els.drawerBackdrop.addEventListener("click", closeDrawer);
  els.openAboutBtn.addEventListener("click", openAboutModal);
  els.closeAboutBtn.addEventListener("click", closeAboutModal);
  els.aboutBackdrop.addEventListener("click", closeAboutModal);
  els.openLegalBtn.addEventListener("click", openLegalModal);
  els.closeLegalBtn.addEventListener("click", closeLegalModal);
  els.legalBackdrop.addEventListener("click", closeLegalModal);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (!els.legalModal.hidden) {
        closeLegalModal();
      } else if (!els.aboutModal.hidden) {
        closeAboutModal();
      } else if (!els.localDrawer.hidden) {
        closeDrawer();
      } else if (gamesController.isOpen()) {
        gamesController.close();
        if (els.gamesToggleBtn) els.gamesToggleBtn.focus();
      } else if (els.kbdHintNote && !els.kbdHintNote.hidden) {
        els.kbdHintNote.hidden = true;
        if (els.kbdHintBtn) els.kbdHintBtn.setAttribute("aria-expanded", "false");
      }
      return;
    }

    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (!els.legalModal.hidden || !els.aboutModal.hidden || !els.localDrawer.hidden) return;

    const active = document.activeElement;
    const tag = active ? active.tagName : "";
    if (
      tag === "INPUT" ||
      tag === "TEXTAREA" ||
      tag === "SELECT" ||
      (active && active instanceof HTMLElement && active.isContentEditable) ||
      (active && els.gamesPanel && els.gamesPanel.contains(active))
    ) {
      return;
    }

    if (e.key === "?" && els.kbdHintBtn && els.kbdHintNote) {
      e.preventDefault();
      const nextShow = els.kbdHintNote.hidden;
      els.kbdHintNote.hidden = !nextShow;
      els.kbdHintBtn.setAttribute("aria-expanded", String(nextShow));
    } else if (e.key === "j" || e.key === "J") {
      e.preventDefault();
      moveKeyboardSelection(1);
    } else if (e.key === "k" || e.key === "K") {
      e.preventDefault();
      moveKeyboardSelection(-1);
    }
  });

  // Export JSON
  els.exportProfileBtn.addEventListener("click", () => {
    const json = buildProfileExport(state.prefs, state.signals);
    const blob = new Blob([json], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "trame247-local-profile.json";
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
    els.importFeedback.textContent = "Profile exported as JSON.";
  });

  // Import JSON
  els.importProfileInput.addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      const restored = await importProfileData(text);
      state.prefs = restored.prefs;
      state.signals = restored.signals;
      const feed = await loadArticlesFeed({
        maxItems: MAX_ARTICLES_PER_REFRESH,
        editionSeed: state.prefs.editionSeed
      });
      applyFeedResult(feed);
      syncControlsFromPrefs();
      recomputeFeed();
      els.importFeedback.textContent = "Profile imported and applied locally.";
      showToast("Local preferences restored.");
    } catch (err) {
      els.importFeedback.textContent = err instanceof Error ? err.message : "Import failed.";
    } finally {
      els.importProfileInput.value = "";
    }
  });

  // Two-step profile reset (no window.confirm)
  els.resetProfileBtn.addEventListener("click", () => {
    els.resetConfirmArea.hidden = true;
    els.resetConfirmPrompt.hidden = false;
    els.cancelResetBtn.focus();
  });

  els.cancelResetBtn.addEventListener("click", () => {
    els.resetConfirmPrompt.hidden = true;
    els.resetConfirmArea.hidden = false;
    els.resetProfileBtn.focus();
  });

  els.confirmResetBtn.addEventListener("click", async () => {
    const reset = await resetLocalProfile();
    state.prefs = reset.prefs;
    state.signals = reset.signals;
    state.query = "";
    els.searchInput.value = "";
    els.searchClear.hidden = true;
    const feed = await loadArticlesFeed({
      maxItems: MAX_ARTICLES_PER_REFRESH,
      editionSeed: state.prefs.editionSeed
    });
    applyFeedResult(feed);
    syncControlsFromPrefs();
    recomputeFeed();
    els.resetConfirmPrompt.hidden = true;
    els.resetConfirmArea.hidden = false;
    els.importFeedback.textContent = "Local profile reset.";
    showToast("Local profile reset.");
  });
}

async function init() {
  state.previousVisitMs = readAndTouchLastVisit();
  const [signals, feed] = await Promise.all([
    loadSignals(),
    loadArticlesFeed({
      maxItems: MAX_ARTICLES_PER_REFRESH,
      editionSeed: state.prefs.editionSeed
    })
  ]);
  state.signals = signals;
  applyFeedResult(feed);
  syncControlsFromPrefs();
  bindEvents();
  setupInfiniteScroll();
  recomputeFeed();
}

init();
