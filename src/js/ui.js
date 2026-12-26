/**
 * Trame247 — Rendu DOM pur et sécurisé (sans innerHTML sur données externes)
 */

import { CATEGORY_LABELS, MAX_ARTICLES_PER_REFRESH, sanitizeHttpUrl } from "./articles-data.js";

function formatRelativeTime(minutesAgo) {
  if (minutesAgo < 60) {
    return `${minutesAgo}m ago`;
  }
  const hours = Math.floor(minutesAgo / 60);
  if (hours < 24) {
    return `${hours}h ago`;
  }
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

function normalizeLangAttr(rawLang) {
  const clean = String(rawLang || "").trim().toLowerCase();
  return /^[a-z]{2,3}(-[a-z0-9]{2,8})*$/.test(clean) ? clean : "";
}

function applySafeExternalLink(anchor, rawUrl) {
  const safeUrl = sanitizeHttpUrl(rawUrl);
  if (safeUrl) {
    anchor.href = safeUrl;
    anchor.target = "_blank";
    anchor.rel = "noopener";
  } else {
    anchor.removeAttribute("href");
    anchor.setAttribute("aria-disabled", "true");
  }
  return safeUrl;
}

function stripExcerptBoilerplate(text) {
  let out = String(text || "").trim();
  if (!out) return "";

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

  const creditPrefixRe =
    /^(?:(?:image|photo|photograph|picture|illustration|file\s+photo|photo\s+credit|image\s+credit|image\s+caption|caption|credit|courtesy\s+of|photo\s+by|image\s+by)\s*(?::\s*|\s+))[^.\n]{1,180}\.\s+/i;
  for (let i = 0; i < 4; i += 1) {
    const match = out.match(creditPrefixRe);
    if (!match) break;
    const prefix = match[0];
    if (!/^(?:image|photo|photograph|picture|illustration|file\s+photo|photo\s+credit|image\s+credit|image\s+caption|caption|credit)\s*:|^courtesy\s+of\b|^(?:photo|image)\s+by\b|^file\s+photo\b/i.test(prefix)) {
      break;
    }
    const rest = out.slice(prefix.length).trim();
    if (rest.length < 20) break;
    out = rest;
  }

  return out;
}

function createMetaSeparator() {
  const sep = document.createElement("span");
  sep.className = "meta-sep";
  sep.setAttribute("aria-hidden", "true");
  sep.textContent = "·";
  return sep;
}

function estimateReadingMinutes(article) {
  const text = `${article.displayTitle || article.title || ""} ${article.excerpt || ""}`.trim();
  const words = text ? text.split(/\s+/).filter(Boolean).length : 0;
  return Math.max(1, Math.ceil(words / 180));
}

const PAYWALL_SOURCES = new Set([
  "404 media",
  "bon pour la tête",
  "haaretz",
  "le monde",
  "le monde diplomatique",
  "le soir",
  "next",
  "nikkei asia",
  "the globe and mail",
  "the local sweden"
]);

const METERED_SOURCES = new Set([
  "bon appétit",
  "buenos aires times",
  "der spiegel international",
  "el país english",
  "le devoir",
  "le temps",
  "mada masr",
  "mexico news daily",
  "mit technology review",
  "nature news",
  "project syndicate",
  "stat news",
  "télérama",
  "the diplomat",
  "the hindu",
  "the national uae",
  "usbek & rica",
  "vogue",
  "wallpaper*"
]);

export function getSourceAccessInfo(article) {
  const sourceKey = String(article?.source || "").trim().toLowerCase();
  if (PAYWALL_SOURCES.has(sourceKey)) {
    return {
      type: "paywall",
      label: "Paywall",
      detail: "Indicative: typically requires a subscription (subject to publisher changes)"
    };
  }
  if (METERED_SOURCES.has(sourceKey)) {
    return {
      type: "metered",
      label: "Metered",
      detail: "Indicative: metered quota, free sign-in, or mixed paid articles"
    };
  }
  return null;
}

function buildSourceTooltip(source, sourceInfo, fallbackArticle) {
  const count = sourceInfo?.count || 1;
  const cats =
    sourceInfo?.categories?.length > 0
      ? sourceInfo.categories.map((c) => CATEGORY_LABELS[c] || c).join(", ")
      : CATEGORY_LABELS[fallbackArticle.category] || fallbackArticle.category;
  const region = sourceInfo?.region || fallbackArticle.region || "Global";
  const locale = `${fallbackArticle.country} (${fallbackArticle.lang.toUpperCase()})`;
  const accessInfo = getSourceAccessInfo(fallbackArticle);
  const accessText = accessInfo ? ` · Indicative: ${accessInfo.label}` : "";
  return `${source} · ${cats} · ${region} · ${locale}${accessText} · ${count} article${count === 1 ? "" : "s"} in this edition`;
}

function buildSourceIdentityPanel(source, sourceInfo, fallbackArticle) {
  const panel = document.createElement("div");
  panel.className = "source-id-card";
  panel.hidden = true;

  const head = document.createElement("div");
  head.className = "source-id-head";

  const title = document.createElement("strong");
  title.className = "source-id-name";
  title.textContent = source;

  const count = sourceInfo?.count || 1;
  const countBadge = document.createElement("span");
  countBadge.className = "source-id-count";
  countBadge.textContent = `${count} article${count === 1 ? "" : "s"} in edition`;

  head.append(title, countBadge);

  const details = document.createElement("div");
  details.className = "source-id-details";

  const cats =
    sourceInfo?.categories?.length > 0
      ? sourceInfo.categories.map((c) => CATEGORY_LABELS[c] || c).join(", ")
      : CATEGORY_LABELS[fallbackArticle.category] || fallbackArticle.category;
  const region = sourceInfo?.region || fallbackArticle.region || "Global";
  const locales =
    sourceInfo?.locales?.length > 0
      ? sourceInfo.locales.join(", ")
      : `${fallbackArticle.country} (${fallbackArticle.lang.toUpperCase()})`;
  const accessInfo = getSourceAccessInfo(fallbackArticle);

  const catLine = document.createElement("span");
  catLine.textContent = `Category: ${cats}`;

  const geoLine = document.createElement("span");
  geoLine.textContent = `Region / Lang: ${region} · ${locales} · Access (indicative): ${
    accessInfo ? accessInfo.label : "Usually open"
  }`;

  details.append(catLine, geoLine);
  panel.append(head, details);
  return panel;
}

/**
 * Construit une carte d'actualité compacte et homogène.
 */
export function createArticleCard(article, options) {
  const {
    isRead,
    isSaved = false,
    isNew = false,
    calmMode = false,
    sourceInfo = null,
    onOpenArticle,
    onShareArticle,
    onToggleSave
  } = options;

  const card = document.createElement("article");
  card.className = isRead ? "news-card is-read" : "news-card";
  card.dataset.articleId = article.id;

  const top = document.createElement("div");
  top.className = "card-top";

  // Ligne de métadonnées : Catégorie · Source (interactive) · Pays · Ancienneté · Temps de lecture · Nouveau
  const meta = document.createElement("div");
  meta.className = "card-meta";

  const catSpan = document.createElement("span");
  catSpan.className = "meta-category";
  catSpan.dataset.cat = article.category;
  catSpan.textContent = CATEGORY_LABELS[article.category] || article.category;

  const sourceBtn = document.createElement("button");
  sourceBtn.type = "button";
  sourceBtn.className = "meta-source-btn";
  sourceBtn.setAttribute("aria-expanded", "false");
  sourceBtn.setAttribute("title", buildSourceTooltip(article.source, sourceInfo, article));
  sourceBtn.textContent = article.source;

  const sourcePanel = buildSourceIdentityPanel(article.source, sourceInfo, article);
  sourceBtn.addEventListener("click", () => {
    const nextOpen = sourcePanel.hidden;
    sourcePanel.hidden = !nextOpen;
    sourceBtn.setAttribute("aria-expanded", String(nextOpen));
  });

  const localeSpan = document.createElement("span");
  localeSpan.textContent = `${article.country} (${article.lang.toUpperCase()})`;

  const timeSpan = document.createElement("span");
  timeSpan.textContent = formatRelativeTime(article.minutesAgo);

  const readTimeSpan = document.createElement("span");
  readTimeSpan.className = "meta-read-time";
  readTimeSpan.textContent = `${estimateReadingMinutes(article)} min read`;

  const metaRowPrimary = document.createElement("div");
  metaRowPrimary.className = "card-meta-row card-meta-primary";
  metaRowPrimary.append(
    catSpan,
    createMetaSeparator(),
    sourceBtn
  );

  const metaRowSecondary = document.createElement("div");
  metaRowSecondary.className = "card-meta-row card-meta-secondary";
  metaRowSecondary.append(
    localeSpan,
    createMetaSeparator(),
    timeSpan,
    createMetaSeparator(),
    readTimeSpan
  );

  const accessInfo = getSourceAccessInfo(article);
  if (accessInfo) {
    const accessBadge = document.createElement("span");
    accessBadge.className = "meta-access-badge";
    accessBadge.dataset.access = accessInfo.type;
    accessBadge.title = accessInfo.detail;
    accessBadge.textContent = accessInfo.label;
    metaRowSecondary.append(createMetaSeparator(), accessBadge);
  }

  if (isNew) {
    const newBadge = document.createElement("span");
    newBadge.className = "meta-new-badge";
    newBadge.textContent = "New";
    metaRowSecondary.append(createMetaSeparator(), newBadge);
  }

  meta.append(metaRowPrimary, metaRowSecondary);

  // Titre cliquable vers l'article d'origine (règle des 3 clics : 1 clic direct)
  const titleLink = document.createElement("a");
  titleLink.className = "card-title-link";
  if (applySafeExternalLink(titleLink, article.url)) {
    titleLink.addEventListener("click", () => onOpenArticle(article));
  }

  const articleLang = normalizeLangAttr(article.lang || article.language);

  const titleEl = document.createElement("h2");
  titleEl.className = "card-title";
  if (articleLang) {
    titleEl.lang = articleLang;
  }
  titleEl.textContent = article.displayTitle || article.title;
  titleLink.appendChild(titleEl);

  const excerptEl = document.createElement("p");
  excerptEl.className = "card-excerpt";
  if (articleLang) {
    excerptEl.lang = articleLang;
  }
  excerptEl.textContent = stripExcerptBoilerplate(article.excerpt);

  top.append(meta, sourcePanel);

  const thumbUrl = !calmMode
    ? sanitizeHttpUrl(article.imageUrl || article.image || article.thumbnail || article.thumbnailUrl)
    : null;
  if (thumbUrl) {
    card.classList.add("has-thumb");
    const thumbLink = document.createElement("a");
    thumbLink.className = "card-thumb-link";
    thumbLink.tabIndex = -1;
    thumbLink.setAttribute("aria-hidden", "true");
    if (applySafeExternalLink(thumbLink, article.url)) {
      thumbLink.addEventListener("click", () => onOpenArticle(article));
    }

    const thumbImg = document.createElement("img");
    thumbImg.className = "card-thumb";
    thumbImg.src = thumbUrl;
    thumbImg.alt = "";
    thumbImg.loading = "lazy";
    thumbImg.decoding = "async";
    thumbImg.referrerPolicy = "no-referrer";
    thumbImg.addEventListener("error", () => {
      thumbLink.hidden = true;
      thumbLink.remove();
      card.classList.remove("has-thumb");
      card.classList.add("no-thumb");
    });

    thumbLink.appendChild(thumbImg);
    top.appendChild(thumbLink);
  } else {
    card.classList.add("no-thumb");
  }

  top.append(titleLink, excerptEl);

  if (article.wasCalmed) {
    const calmNote = document.createElement("p");
    calmNote.className = "card-calm-note";
    calmNote.textContent = "Softened by Calm Mode";
    top.appendChild(calmNote);
  }

  // Bloc doublons regroupés localement
  if (Array.isArray(article.duplicates) && article.duplicates.length > 0) {
    const clusterWrap = document.createElement("div");
    clusterWrap.className = "card-cluster";

    const count = article.duplicates.length;
    const toggleBtn = document.createElement("button");
    toggleBtn.type = "button";
    toggleBtn.className = "cluster-toggle";
    toggleBtn.setAttribute("aria-expanded", "false");
    toggleBtn.textContent =
      count === 1
        ? "+ 1 more source on this story"
        : `+ ${count} more sources on this story`;

    const list = document.createElement("ul");
    list.className = "cluster-list";
    list.hidden = true;

    for (const dup of article.duplicates) {
      const li = document.createElement("li");
      li.className = "cluster-item";
      const dupLang = normalizeLangAttr(dup.lang || dup.language);
      if (dupLang) {
        li.lang = dupLang;
      }

      const dupLink = document.createElement("a");
      if (applySafeExternalLink(dupLink, dup.url)) {
        dupLink.addEventListener("click", () => onOpenArticle(dup));
      }

      const dupSource = document.createElement("span");
      dupSource.className = "cluster-item-source";
      dupSource.textContent = `${dup.source} — `;

      dupLink.append(dupSource, document.createTextNode(dup.displayTitle || dup.title));
      li.appendChild(dupLink);
      list.appendChild(li);
    }

    toggleBtn.addEventListener("click", () => {
      const nextExpanded = list.hidden;
      list.hidden = !nextExpanded;
      toggleBtn.setAttribute("aria-expanded", String(nextExpanded));
    });

    clusterWrap.append(toggleBtn, list);
    top.appendChild(clusterWrap);
  }

  // Pied de carte : lien direct vers média d'origine + bouton partage
  const footer = document.createElement("div");
  footer.className = "card-footer";

  const readLink = document.createElement("a");
  readLink.className = "card-read-link";
  const safeReadUrl = applySafeExternalLink(readLink, article.url);
  const readLinkText = document.createElement("span");
  readLinkText.className = "card-read-link-text";
  readLinkText.textContent = `Read on ${article.source}`;
  const readLinkArrow = document.createElement("span");
  readLinkArrow.className = "card-read-arrow";
  readLinkArrow.setAttribute("aria-hidden", "true");
  readLinkArrow.textContent = "↗";
  readLink.append(readLinkText, readLinkArrow);
  readLink.title = `Read on ${article.source}`;
  if (safeReadUrl) {
    readLink.addEventListener("click", () => onOpenArticle(article));
  }

  const footerActions = document.createElement("div");
  footerActions.className = "card-footer-actions";

  const saveBtn = document.createElement("button");
  saveBtn.type = "button";
  saveBtn.className = isSaved ? "card-save-btn is-saved" : "card-save-btn";
  saveBtn.setAttribute("aria-pressed", String(Boolean(isSaved)));
  saveBtn.setAttribute(
    "aria-label",
    isSaved
      ? `Remove ${article.displayTitle || article.title} from saved articles`
      : `Save ${article.displayTitle || article.title} for later`
  );
  saveBtn.textContent = isSaved ? "Saved" : "Save";
  saveBtn.addEventListener("click", () => {
    if (onToggleSave) {
      onToggleSave(article);
    }
  });

  const shareBtn = document.createElement("button");
  shareBtn.type = "button";
  shareBtn.className = "card-share-btn";
  shareBtn.setAttribute("aria-label", `Share article ${article.displayTitle || article.title}`);
  shareBtn.textContent = "Share";
  shareBtn.addEventListener("click", () => onShareArticle(article));

  footerActions.append(saveBtn, shareBtn);
  footer.append(readLink, footerActions);
  card.append(top, footer);

  return card;
}

/**
 * Affiche l'encart éditorial « Essential read » au-dessus de la grille.
 */
export function renderEssentialRead(container, spotlight, options) {
  if (!container) return;
  const previousArticleId = container.dataset.articleId;
  const wasExpanded = container.dataset.sourcesExpanded === "true";
  container.textContent = "";

  if (!spotlight || !spotlight.article) {
    container.hidden = true;
    delete container.dataset.articleId;
    delete container.dataset.sourcesExpanded;
    return;
  }

  const { article, sources, sourceCount, isConvergent } = spotlight;
  const {
    isRead,
    isSaved = false,
    isNew = false,
    onOpenArticle,
    onShareArticle,
    onToggleSave
  } = options;

  let isExpanded = previousArticleId === article.id ? wasExpanded : false;
  container.hidden = false;
  container.dataset.articleId = article.id;
  container.dataset.sourcesExpanded = String(isExpanded);
  container.classList.toggle("is-read", Boolean(isRead));

  const inner = document.createElement("div");
  inner.className = "essential-inner";

  const body = document.createElement("div");
  body.className = "essential-body";

  const meta = document.createElement("div");
  meta.className = "essential-meta";

  const badge = document.createElement("span");
  badge.className = "essential-badge";
  badge.textContent = "Essential read";

  const convergenceSpan = document.createElement("span");
  convergenceSpan.className = "essential-convergence";

  if (isConvergent && sourceCount >= 2) {
    const defaultSources = sources.slice(0, 2);
    const extraCount = Math.max(0, sources.length - 2);

    const sourcesText = document.createElement("span");
    sourcesText.className = "essential-sources-text";

    const updateSourcesLabel = () => {
      const shown = isExpanded || extraCount === 0 ? sources : defaultSources;
      sourcesText.textContent = `${sourceCount} converging sources · ${shown.join(", ")}`;
    };

    updateSourcesLabel();
    convergenceSpan.appendChild(sourcesText);

    if (extraCount > 0) {
      const toggleBtn = document.createElement("button");
      toggleBtn.type = "button";
      toggleBtn.className = "essential-sources-toggle";

      const syncToggleUi = () => {
        toggleBtn.setAttribute("aria-expanded", String(isExpanded));
        toggleBtn.setAttribute(
          "aria-label",
          isExpanded
            ? "Show fewer converging sources"
            : `Show ${extraCount} more converging source${extraCount === 1 ? "" : "s"}`
        );
        toggleBtn.textContent = isExpanded ? "Less" : `+${extraCount}`;
      };

      syncToggleUi();
      toggleBtn.addEventListener("click", () => {
        isExpanded = !isExpanded;
        container.dataset.sourcesExpanded = String(isExpanded);
        updateSourcesLabel();
        syncToggleUi();
      });

      convergenceSpan.appendChild(toggleBtn);
    }
  } else {
    convergenceSpan.textContent = `Latest story · ${article.source}`;
  }

  const timeSpan = document.createElement("span");
  timeSpan.className = "essential-time";
  timeSpan.textContent = formatRelativeTime(article.minutesAgo);

  const readTimeSpan = document.createElement("span");
  readTimeSpan.className = "meta-read-time";
  readTimeSpan.textContent = `${estimateReadingMinutes(article)} min read`;

  meta.append(
    badge,
    createMetaSeparator(),
    convergenceSpan,
    createMetaSeparator(),
    timeSpan,
    createMetaSeparator(),
    readTimeSpan
  );

  const accessInfo = getSourceAccessInfo(article);
  if (accessInfo) {
    const accessBadge = document.createElement("span");
    accessBadge.className = "meta-access-badge";
    accessBadge.dataset.access = accessInfo.type;
    accessBadge.title = accessInfo.detail;
    accessBadge.textContent = accessInfo.label;
    meta.append(createMetaSeparator(), accessBadge);
  }

  if (isNew) {
    const newBadge = document.createElement("span");
    newBadge.className = "meta-new-badge";
    newBadge.textContent = "New";
    meta.append(createMetaSeparator(), newBadge);
  }

  const titleLink = document.createElement("a");
  titleLink.className = "essential-title-link";
  if (applySafeExternalLink(titleLink, article.url)) {
    titleLink.addEventListener("click", () => onOpenArticle(article));
  }

  const titleEl = document.createElement("h2");
  titleEl.className = "essential-title";
  const essentialLang = normalizeLangAttr(article.lang || article.language);
  if (essentialLang) {
    titleEl.lang = essentialLang;
  }
  titleEl.textContent = article.displayTitle || article.title;
  titleLink.appendChild(titleEl);

  body.append(meta, titleLink);

  if (article.wasCalmed) {
    const calmNote = document.createElement("p");
    calmNote.className = "card-calm-note";
    calmNote.textContent = "Softened by Calm Mode";
    body.appendChild(calmNote);
  }

  const actions = document.createElement("div");
  actions.className = "essential-actions";

  const readLink = document.createElement("a");
  readLink.className = "essential-read-link";
  const safeEssentialReadUrl = applySafeExternalLink(readLink, article.url);
  readLink.textContent = `Read on ${article.source} ↗`;
  if (safeEssentialReadUrl) {
    readLink.addEventListener("click", () => onOpenArticle(article));
  }

  const saveBtn = document.createElement("button");
  saveBtn.type = "button";
  saveBtn.className = isSaved ? "card-save-btn is-saved" : "card-save-btn";
  saveBtn.setAttribute("aria-pressed", String(Boolean(isSaved)));
  saveBtn.setAttribute(
    "aria-label",
    isSaved
      ? `Remove ${article.displayTitle || article.title} from saved articles`
      : `Save ${article.displayTitle || article.title} for later`
  );
  saveBtn.textContent = isSaved ? "Saved" : "Save";
  saveBtn.addEventListener("click", () => {
    if (onToggleSave) {
      onToggleSave(article);
    }
  });

  const shareBtn = document.createElement("button");
  shareBtn.type = "button";
  shareBtn.className = "card-share-btn";
  shareBtn.setAttribute("aria-label", `Share article ${article.displayTitle || article.title}`);
  shareBtn.textContent = "Share";
  shareBtn.addEventListener("click", () => onShareArticle(article));

  actions.append(readLink, saveBtn, shareBtn);
  inner.append(body, actions);
  container.appendChild(inner);
}

/**
 * Updates readable local indicators inside the local drawer.
 */
export function renderDrawerStats(container, signals, prefs) {
  container.textContent = "";

  const items = [
    { label: "Articles opened", value: String((signals.readIds || []).length) },
    { label: "Local shares", value: String(signals.shareCount || 0) },
    {
      label: "Calm Mode",
      value: prefs.calmMode ? "On" : "Off"
    },
    {
      label: "Edition cap",
      value: `${MAX_ARTICLES_PER_REFRESH} articles`
    }
  ];

  for (const item of items) {
    const row = document.createElement("div");
    row.className = "stat-row";

    const dt = document.createElement("dt");
    dt.textContent = item.label;

    const dd = document.createElement("dd");
    dd.textContent = item.value;

    row.append(dt, dd);
    container.appendChild(row);
  }
}

/**
 * Renders the saved articles list inside the local drawer.
 */
export function renderDrawerSavedList(container, savedArticles, options = {}) {
  if (!container) return;
  container.textContent = "";

  if (!Array.isArray(savedArticles) || savedArticles.length === 0) {
    const empty = document.createElement("p");
    empty.className = "drawer-saved-empty";
    empty.textContent = "No saved articles yet. Click Save on any story card.";
    container.appendChild(empty);
    return;
  }

  const { onOpenArticle, onRemoveSaved } = options;
  const list = document.createElement("ul");
  list.className = "drawer-saved-items";

  for (const item of savedArticles.slice(0, 20)) {
    const li = document.createElement("li");
    li.className = "drawer-saved-item";

    const link = document.createElement("a");
    link.className = "drawer-saved-link";
    const safeSavedUrl = applySafeExternalLink(link, item.url);
    const itemLang = normalizeLangAttr(item.lang || item.language);
    if (itemLang) {
      link.lang = itemLang;
    }
    link.textContent = item.displayTitle || item.title;
    if (onOpenArticle && safeSavedUrl) {
      link.addEventListener("click", () => onOpenArticle(item));
    }

    const metaRow = document.createElement("div");
    metaRow.className = "drawer-saved-meta";

    const sourceLabel = document.createElement("span");
    sourceLabel.textContent = item.source;

    const removeBtn = document.createElement("button");
    removeBtn.type = "button";
    removeBtn.className = "drawer-saved-remove";
    removeBtn.setAttribute("aria-label", `Remove ${item.displayTitle || item.title} from saved`);
    removeBtn.textContent = "Remove";
    removeBtn.addEventListener("click", () => {
      if (onRemoveSaved) {
        onRemoveSaved(item);
      }
    });

    metaRow.append(sourceLabel, removeBtn);
    li.append(link, metaRow);
    list.appendChild(li);
  }

  container.appendChild(list);
}

