/**
 * Trame247 — Intelligence locale côté navigateur (zéro API, zéro serveur)
 * Regroupement de doublons, Mode Calme anti-clickbait et classement prédictif local.
 */

const STOP_WORDS = new Set([
  "le", "la", "les", "un", "une", "des", "du", "de", "d", "et", "ou", "en", "dans",
  "sur", "pour", "par", "avec", "sans", "sous", "vers", "chez", "ce", "cet", "cette",
  "ces", "son", "sa", "ses", "leur", "leurs", "qui", "que", "quoi", "dont", "plus",
  "moins", "est", "sont", "ont", "va", "vont", "aux", "au", "the", "a", "an", "and",
  "or", "in", "on", "for", "by", "with", "to", "of", "as", "is", "are", "at", "from"
]);

const SENSATIONAL_PATTERNS = [
  /\bchoc\b/i,
  /\bscandale\b/i,
  /\bincroyable\b/i,
  /\bcatastrophe\b/i,
  /\bmiracle\b/i,
  /\bbouleverser\b/i,
  /\bvous n'allez pas croire\b/i,
  /\btout bloquer\b/i,
  /\btout changer\b/i,
  /\bpersonne ne parle\b/i,
  /\bbreaking\b/i,
  /\bshocking\b/i,
  /\byou won't believe\b/i,
  /^(breaking news|breaking|exclusive|watch|live)\s*:/i
];

function normalizeText(str) {
  return String(str || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function tokenize(str) {
  const words = normalizeText(str).split(" ");
  const tokens = new Set();
  for (const word of words) {
    if (word.length >= 3 && !STOP_WORDS.has(word)) {
      tokens.add(word);
    }
  }
  return tokens;
}

function jaccardSimilarity(setA, setB) {
  if (setA.size === 0 || setB.size === 0) return 0;
  let intersection = 0;
  for (const item of setA) {
    if (setB.has(item)) intersection += 1;
  }
  const union = setA.size + setB.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

/**
 * Évalue le niveau sensationnaliste d'un titre (0 à 100).
 */
export function computeClickbaitScore(title) {
  if (!title) return 0;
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

  return Math.min(100, score);
}

/**
 * Produit localement une formulation factuelle et sobre pour le Mode Calme.
 */
export function calmHeadline(article) {
  if (article.calmTitle) {
    return article.calmTitle;
  }
  let cleaned = article.title
    .replace(/^(CHOC|INCROYABLE|SCANDALE CACHÉ|URGENT|ALERTE|BREAKING NEWS|BREAKING|EXCLUSIVE|WATCH|LIVE)\s*:\s*/i, "")
    .replace(/[!?]{2,}/g, ".")
    .replace(/\b([A-ZÀ-Ÿ]{4,})\b/g, (m) => m.charAt(0) + m.slice(1).toLowerCase())
    .trim();

  if (cleaned.endsWith(".")) {
    cleaned = cleaned.slice(0, -1);
  }
  return cleaned;
}

/**
 * Applique le Mode Calme anti-clickbait sur la liste d'articles.
 */
export function applyCalmMode(articles, enabled) {
  let calmedCount = 0;

  const processed = articles.map((article) => {
    const baseScore = computeClickbaitScore(article.title);
    const clickbaitScore = article.calmFlag === false ? Math.max(baseScore, 40) : baseScore;
    if (!enabled) {
      return {
        ...article,
        clickbaitScore,
        displayTitle: article.title,
        wasCalmed: false
      };
    }

    const needsCalm = clickbaitScore >= 25 || Boolean(article.calmTitle) || article.calmFlag === false;
    if (needsCalm) {
      calmedCount += 1;
    }

    return {
      ...article,
      clickbaitScore,
      displayTitle: needsCalm ? calmHeadline(article) : article.title,
      wasCalmed: needsCalm
    };
  });

  return { articles: processed, calmedCount };
}

/**
 * Regroupe localement les articles traitant d'un même sujet (doublons inter-sources).
 */
export function groupDuplicateArticles(articles, enabled) {
  if (!enabled) {
    return {
      articles: articles.map((a) => ({ ...a, duplicates: [] })),
      clusteredCount: 0
    };
  }

  const visited = new Set();
  const grouped = [];
  let clusteredCount = 0;

  const tokenCache = new Map();
  for (const a of articles) {
    const combined = `${a.displayTitle || a.title} ${(a.topics || []).join(" ")}`;
    tokenCache.set(a.id, tokenize(combined));
  }

  for (let i = 0; i < articles.length; i++) {
    const anchor = articles[i];
    if (visited.has(anchor.id)) continue;

    const cluster = [anchor];
    visited.add(anchor.id);

    const anchorTokens = tokenCache.get(anchor.id);

    for (let j = i + 1; j < articles.length; j++) {
      const candidate = articles[j];
      if (visited.has(candidate.id)) continue;

      const sameHint = Boolean(anchor.clusterHint && anchor.clusterHint === candidate.clusterHint);
      let isSimilar = sameHint;

      if (!isSimilar && anchor.category === candidate.category) {
        const sim = jaccardSimilarity(anchorTokens, tokenCache.get(candidate.id));
        if (sim >= 0.48) {
          isSimilar = true;
        }
      }

      if (isSimilar) {
        cluster.push(candidate);
        visited.add(candidate.id);
      }
    }

    // Choisir l'article principal le plus sobre (score clickbait minimal, puis le plus récent)
    cluster.sort((a, b) => {
      const scoreDiff = (a.clickbaitScore || 0) - (b.clickbaitScore || 0);
      if (scoreDiff !== 0) return scoreDiff;
      return a.minutesAgo - b.minutesAgo;
    });

    const primary = cluster[0];
    const duplicates = cluster.slice(1);
    clusteredCount += duplicates.length;

    grouped.push({
      ...primary,
      duplicates
    });
  }

  return { articles: grouped, clusteredCount };
}

/**
 * Filtre par pays / langue selon la sélection du lecteur.
 */
export function filterByLocale(articles, localeGroup) {
  if (!localeGroup || localeGroup === "all") {
    return articles;
  }
  if (localeGroup === "EU-multi") {
    return articles.filter(
      (a) =>
        a.localeGroup === "EU-multi" ||
        a.region === "Europe" ||
        ["FR", "BE", "CH", "EU", "DE", "ES", "IT", "NL", "DK", "SE", "NO", "PL", "GB"].includes(a.country)
    );
  }
  return articles.filter((a) => a.localeGroup === localeGroup);
}

/**
 * Filtre par recherche textuelle instantanée (titre, résumé, source, thèmes).
 */
export function filterByQuery(articles, query) {
  const q = normalizeText(query);
  if (!q) return articles;

  const terms = q.split(" ").filter(Boolean);
  return articles.filter((article) => {
    const haystack = normalizeText(
      `${article.displayTitle || article.title} ${article.excerpt} ${article.source} ${(article.topics || []).join(" ")} ${article.country}`
    );
    return terms.every((t) => haystack.includes(t));
  });
}

/**
 * Classe les articles localement selon le mode choisi et les signaux du tiroir local.
 */
export function rankArticles(articles, signals, sortMode = "recommended") {
  const copy = [...articles];

  if (sortMode === "recent") {
    return copy.sort((a, b) => a.minutesAgo - b.minutesAgo);
  }

  if (sortMode === "blindspots") {
    const priority = { "angles-morts": 0, nouveautes: 1, habitudes: 2 };
    return copy.sort((a, b) => {
      const pDiff = (priority[a.category] ?? 3) - (priority[b.category] ?? 3);
      if (pDiff !== 0) return pDiff;
      return a.minutesAgo - b.minutesAgo;
    });
  }

  // Tri « Pertinence locale » : fraîcheur + affinités apprises localement + bonus anti-bulle
  const readSet = new Set(signals?.readIds || []);
  const catClicks = signals?.categoryClicks || {};
  const sourceWeights = signals?.sourceWeights || {};
  const topicWeights = signals?.topicWeights || {};

  const maxCatClick = Math.max(1, ...Object.values(catClicks));

  const scoreOf = (article) => {
    const freshness = 1 / (1 + article.minutesAgo / 240);
    const catAffinity = ((catClicks[article.category] || 0) / maxCatClick) * 0.22;
    const sourceAffinity = Math.min(0.2, (sourceWeights[article.source] || 0) * 0.04);

    let topicAffinity = 0;
    for (const topic of article.topics || []) {
      topicAffinity += Math.min(0.08, (topicWeights[topic] || 0) * 0.025);
    }
    topicAffinity = Math.min(0.24, topicAffinity);

    // Maintient la visibilité des Angles morts et Nouveautés hors routine
    const diversityBonus =
      article.category === "angles-morts" ? 0.16 : article.category === "nouveautes" ? 0.09 : 0;

    const alreadyReadPenalty = readSet.has(article.id) ? -0.35 : 0;

    return freshness + catAffinity + sourceAffinity + topicAffinity + diversityBonus + alreadyReadPenalty;
  };

  return copy.sort((a, b) => scoreOf(b) - scoreOf(a));
}

const CONVERGENCE_EXTRA_STOP_WORDS = new Set([
  "after", "over", "says", "could", "amid", "how", "why", "what", "about", "into",
  "than", "this", "that", "its", "has", "have", "had", "was", "were", "will", "be",
  "not", "but", "more", "first", "new", "apres", "avant", "selon", "entre", "contre",
  "fait", "etre", "avec", "dans", "pour", "deux", "trois", "face", "sous", "vers"
]);

function tokenizeHeadlineForConvergence(title) {
  const words = normalizeText(title).split(" ");
  const tokens = new Set();
  for (const word of words) {
    if (
      word.length >= 3 &&
      !STOP_WORDS.has(word) &&
      !CONVERGENCE_EXTRA_STOP_WORDS.has(word)
    ) {
      tokens.add(word);
    }
  }
  return tokens;
}

function countIntersection(setA, setB) {
  let count = 0;
  for (const item of setA) {
    if (setB.has(item)) count += 1;
  }
  return count;
}

/**
 * Sélectionne l'article « Essential read » à partir de la convergence multi-sources,
 * avec repli propre sur l'article le plus récent si aucun cluster multi-sources ne ressort.
 */
export function selectEssentialRead(articles) {
  if (!Array.isArray(articles) || articles.length === 0) {
    return null;
  }

  const tokenCache = new Map();
  for (const article of articles) {
    tokenCache.set(article.id, tokenizeHeadlineForConvergence(article.displayTitle || article.title));
  }

  const visited = new Set();
  const clusters = [];

  for (let i = 0; i < articles.length; i++) {
    const anchor = articles[i];
    if (visited.has(anchor.id)) continue;

    const cluster = [anchor];
    visited.add(anchor.id);
    const anchorTokens = tokenCache.get(anchor.id);

    for (let j = i + 1; j < articles.length; j++) {
      const candidate = articles[j];
      if (visited.has(candidate.id)) continue;

      const sameHint = Boolean(anchor.clusterHint && anchor.clusterHint === candidate.clusterHint);
      let converges = sameHint;

      if (!converges) {
        const candTokens = tokenCache.get(candidate.id);
        const shared = countIntersection(anchorTokens, candTokens);
        const union = anchorTokens.size + candTokens.size - shared;
        const jaccard = union > 0 ? shared / union : 0;

        if ((shared >= 3 && jaccard >= 0.25) || (shared >= 2 && jaccard >= 0.4)) {
          converges = true;
        }
      }

      if (converges) {
        cluster.push(candidate);
        visited.add(candidate.id);
      }
    }

    const distinctSources = [...new Set(cluster.map((item) => item.source).filter(Boolean))];
    const freshestMinutes = Math.min(...cluster.map((item) => item.minutesAgo));

    clusters.push({
      items: cluster,
      sources: distinctSources,
      sourceCount: distinctSources.length,
      freshestMinutes
    });
  }

  const multiSourceClusters = clusters.filter((c) => c.sourceCount >= 2);

  if (multiSourceClusters.length > 0) {
    multiSourceClusters.sort((a, b) => {
      if (b.sourceCount !== a.sourceCount) return b.sourceCount - a.sourceCount;
      if (b.items.length !== a.items.length) return b.items.length - a.items.length;
      return a.freshestMinutes - b.freshestMinutes;
    });

    const winner = multiSourceClusters[0];
    const sortedItems = [...winner.items].sort((a, b) => {
      const calmDiff = (a.clickbaitScore || 0) - (b.clickbaitScore || 0);
      if (calmDiff !== 0) return calmDiff;
      return a.minutesAgo - b.minutesAgo;
    });

    const lead = sortedItems[0];
    const orderedSources = [
      lead.source,
      ...winner.sources.filter((src) => src !== lead.source)
    ];

    return {
      article: lead,
      sources: orderedSources,
      sourceCount: orderedSources.length,
      isConvergent: true
    };
  }

  // Repli propre : article le plus récent (à fraîcheur égale, le plus sobre)
  const fallbackSorted = [...articles].sort((a, b) => {
    if (a.minutesAgo !== b.minutesAgo) return a.minutesAgo - b.minutesAgo;
    return (a.clickbaitScore || 0) - (b.clickbaitScore || 0);
  });

  const lead = fallbackSorted[0];
  return {
    article: lead,
    sources: lead.source ? [lead.source] : [],
    sourceCount: 1,
    isConvergent: false
  };
}

