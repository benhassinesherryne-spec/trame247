/**
 * Trame247 — 4 client-side editorial mini-games (pure DOM, zero API)
 * Auto-generated from loaded articles: Source Match, Lens Sort, Headline Gap, Freshness Duel.
 */

import { CATEGORY_LABELS, getCanonicalSiteUrl, sanitizeHttpUrl } from "./articles-data.js";

const GAMES_SCORE_KEY = "trame247_games_score_v1";
const TWO_HOURS_MS = 2 * 60 * 60 * 1000;

function normalizeLangAttr(rawLang) {
  const clean = String(rawLang || "").trim().toLowerCase();
  return /^[a-z]{2,3}(-[a-z0-9]{2,8})*$/.test(clean) ? clean : "";
}

export const GAME_MODES = Object.freeze([
  { id: "source-match", label: "Source Match" },
  { id: "lens-sort", label: "Lens Sort" },
  { id: "headline-gap", label: "Headline Gap" },
  { id: "freshness-duel", label: "Freshness Duel" }
]);

const ENGLISH_STOP_WORDS = new Set([
  "about", "after", "again", "against", "among", "around", "before", "being", "below",
  "between", "could", "during", "every", "first", "found", "great", "might", "never",
  "other", "should", "since", "still", "their", "there", "these", "thing", "think",
  "those", "three", "through", "today", "under", "until", "where", "which", "while",
  "world", "would", "years"
]);

const NON_ENGLISH_WORD_BLOCKLIST = new Set([
  "apres", "aujourd", "autre", "autres", "avant", "avoir", "beaucoup", "cette", "chaque",
  "comme", "contre", "culture", "demain", "depuis", "desirer", "economie", "elles",
  "encore", "entre", "etais", "etait", "etant", "faire", "histoire", "jamais", "leurs",
  "moins", "monde", "notre", "nouvelle", "nouvelles", "parce", "parmi", "pendant",
  "plusieurs", "politique", "pour", "premier", "premiere", "presse", "projet", "quand",
  "quelque", "selon", "seront", "societe", "sous", "temps", "toujours", "toute",
  "toutes", "travail", "trois", "votre"
]);

const ENGLISH_DISTRACTOR_BANK = Object.freeze([
  "policy", "energy", "budget", "market", "research", "climate", "transit", "housing",
  "security", "network", "council", "system", "report", "growth", "summit", "reform",
  "digital", "sector", "supply", "border", "voters", "signal", "patent", "carbon",
  "launch", "bridge", "health", "cities", "trade", "court"
]);

function isEnglishArticle(article) {
  return String(article?.lang || article?.language || "").trim().toLowerCase() === "en";
}

export function getTwoHourEditionWindow(now = new Date()) {
  const slotIndex = Math.floor(now.getTime() / TWO_HOURS_MS);
  const start = new Date(slotIndex * TWO_HOURS_MS);
  const end = new Date((slotIndex + 1) * TWO_HOURS_MS);
  const pad2 = (n) => String(n).padStart(2, "0");
  const startUtc = `${pad2(start.getUTCHours())}:00`;
  const endUtc = `${pad2(end.getUTCHours())}:00`;
  const slotKey = `${start.toISOString().slice(0, 13)}:00Z`;
  return {
    slotKey,
    label: `2h edition window · ${startUtc}–${endUtc} UTC`
  };
}

function formatRelativeTime(minutesAgo) {
  if (minutesAgo < 60) return `${minutesAgo}m ago`;
  const hours = Math.floor(minutesAgo / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashSeed(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function shuffleWithRng(items, rng) {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function loadGamesScore() {
  try {
    const raw = window.localStorage.getItem(GAMES_SCORE_KEY);
    if (!raw) return { played: 0, correct: 0, streak: 0 };
    const parsed = JSON.parse(raw);
    return {
      played: Number.isFinite(Number(parsed.played)) && Number(parsed.played) >= 0 ? Math.floor(Number(parsed.played)) : 0,
      correct: Number.isFinite(Number(parsed.correct)) && Number(parsed.correct) >= 0 ? Math.floor(Number(parsed.correct)) : 0,
      streak: Number.isFinite(Number(parsed.streak)) && Number(parsed.streak) >= 0 ? Math.floor(Number(parsed.streak)) : 0
    };
  } catch {
    return { played: 0, correct: 0, streak: 0 };
  }
}

function saveGamesScore(score) {
  try {
    window.localStorage.setItem(GAMES_SCORE_KEY, JSON.stringify(score));
  } catch {
    // Ignore strict private browsing quota errors
  }
}

function extractEnglishKeywords(title) {
  const tokens = String(title || "").split(/\s+/);
  const results = [];
  tokens.forEach((rawToken, idx) => {
    // Require strict ASCII letters (reject accented/non-English words) and avoid mid-word apostrophes
    const match = rawToken.match(/^([^A-Za-zÀ-ÖØ-öø-ÿ’']*)([A-Za-z]{5,})([^A-Za-zÀ-ÖØ-öø-ÿ’']*)$/);
    if (!match) return;
    const [, prefix, core, suffix] = match;
    const lower = core.toLowerCase();
    if (ENGLISH_STOP_WORDS.has(lower) || NON_ENGLISH_WORD_BLOCKLIST.has(lower)) return;
    if (/^[A-Z]{5,}$/.test(core)) return;
    results.push({ idx, prefix, word: core, normalized: lower, suffix, tokens });
  });
  return results;
}

function buildSourceMatchRound(primaryPool, fallbackPool, rng) {
  const useFallback = new Set(primaryPool.map((a) => a.source).filter(Boolean)).size < 4;
  const pool = useFallback ? fallbackPool : primaryPool;
  const distinctSources = [...new Set(pool.map((a) => a.source).filter(Boolean))];
  if (pool.length < 4 || distinctSources.length < 4) {
    return { error: "Not enough distinct sources in the current feed for Source Match." };
  }

  const cleanCandidates = pool.filter((a) => {
    const title = (a.displayTitle || a.title || "").toLowerCase();
    return a.source && !title.includes(a.source.toLowerCase());
  });
  const candidates = cleanCandidates.length > 0 ? cleanCandidates : pool;
  const target = candidates[Math.floor(rng() * candidates.length)];

  const distractors = shuffleWithRng(
    distinctSources.filter((src) => src !== target.source),
    rng
  ).slice(0, 3);
  const options = shuffleWithRng([target.source, ...distractors], rng).map((src) => ({
    value: src,
    label: src
  }));

  const langCode = String(target.lang || target.language || "en").toUpperCase();
  return {
    usedFallback: useFallback,
    promptLabel: "Which publisher ran this headline?",
    headline: target.displayTitle || target.title,
    hint: `${CATEGORY_LABELS[target.category] || target.category} · ${target.country} (${langCode}) · ${formatRelativeTime(target.minutesAgo)}`,
    correctValue: target.source,
    options,
    revealArticle: target,
    explainCorrect: `Matched: published by ${target.source}.`,
    explainWrong: `This headline was published by ${target.source}.`
  };
}

function buildLensSortRound(primaryPool, fallbackPool, rng) {
  const useFallback = primaryPool.length < 1;
  const pool = useFallback ? fallbackPool : primaryPool;
  if (pool.length < 1) {
    return { error: "No articles available to generate a Lens Sort round." };
  }

  const target = pool[Math.floor(rng() * pool.length)];
  const options = [
    { value: "habitudes", label: CATEGORY_LABELS.habitudes || "Habits" },
    { value: "nouveautes", label: CATEGORY_LABELS.nouveautes || "Emerging" },
    { value: "angles-morts", label: CATEGORY_LABELS["angles-morts"] || "Blind spots" }
  ];
  const correctLabel = CATEGORY_LABELS[target.category] || target.category;
  const langCode = String(target.lang || target.language || "en").toUpperCase();
  const baseHint = `${target.source} · ${target.country} (${langCode}) · ${formatRelativeTime(target.minutesAgo)}`;
  const hint = isEnglishArticle(target) && target.excerpt ? `${baseHint} — ${target.excerpt}` : baseHint;

  return {
    usedFallback: useFallback,
    promptLabel: "Which Trame247 lens does this story belong to?",
    headline: target.displayTitle || target.title,
    hint,
    correctValue: target.category,
    options,
    revealArticle: target,
    explainCorrect: `Correct — categorized under ${correctLabel}.`,
    explainWrong: `This story sits in ${correctLabel}.`
  };
}

function buildHeadlineGapRound(primaryPool, fallbackPool, rng) {
  const collectPlayableEnglish = (pool) => {
    const playable = [];
    for (const article of pool) {
      if (!isEnglishArticle(article)) continue;
      const candidates = extractEnglishKeywords(article.displayTitle || article.title);
      if (candidates.length > 0) {
        playable.push({ article, candidates });
      }
    }
    return playable;
  };

  let useFallback = false;
  let playable = collectPlayableEnglish(primaryPool);
  if (playable.length < 4) {
    useFallback = true;
    playable = collectPlayableEnglish(fallbackPool);
  }
  if (playable.length < 1) {
    return { error: "Not enough English headlines with extractable keywords for Headline Gap." };
  }

  const picked = playable[Math.floor(rng() * playable.length)];
  const gapCandidate = picked.candidates[Math.floor(rng() * picked.candidates.length)];
  const maskedTokens = [...gapCandidate.tokens];
  maskedTokens[gapCandidate.idx] = `${gapCandidate.prefix}_____${gapCandidate.suffix}`;
  const maskedHeadline = maskedTokens.join(" ");

  const allEnglishFallbackWords = [];
  const seenNorm = new Set([gapCandidate.normalized]);

  const addCandidatePool = (entries) => {
    for (const entry of entries) {
      if (entry.article.id === picked.article.id) continue;
      for (const c of entry.candidates) {
        if (!seenNorm.has(c.normalized)) {
          seenNorm.add(c.normalized);
          allEnglishFallbackWords.push(c.word.toLowerCase());
        }
      }
    }
  };

  addCandidatePool(playable);
  if (allEnglishFallbackWords.length < 3) {
    addCandidatePool(collectPlayableEnglish(fallbackPool));
  }

  let distractors = shuffleWithRng(allEnglishFallbackWords, rng).slice(0, 3);
  if (distractors.length < 3) {
    const bankExtras = shuffleWithRng(
      ENGLISH_DISTRACTOR_BANK.filter((w) => !seenNorm.has(w)),
      rng
    );
    for (const word of bankExtras) {
      if (distractors.length >= 3) break;
      seenNorm.add(word);
      distractors.push(word);
    }
  }

  if (distractors.length < 3) {
    return { error: "Not enough English vocabulary available for Headline Gap options." };
  }

  const targetWordLower = gapCandidate.word.toLowerCase();
  const options = shuffleWithRng([targetWordLower, ...distractors], rng).map((w) => ({
    value: w,
    label: w
  }));

  return {
    usedFallback: useFallback,
    promptLabel: "Pick the missing English keyword from this headline:",
    headline: maskedHeadline,
    hint: `${picked.article.source} · ${formatRelativeTime(picked.article.minutesAgo)}`,
    correctValue: targetWordLower,
    options,
    revealArticle: picked.article,
    explainCorrect: `Exact match: "${picked.article.displayTitle || picked.article.title}"`,
    explainWrong: `Missing word was "${targetWordLower}": "${picked.article.displayTitle || picked.article.title}"`
  };
}

function buildFreshnessDuelRound(primaryPool, fallbackPool, convergenceMap, roundNum, rng) {
  const useFallback = primaryPool.length < 4;
  const pool = useFallback ? fallbackPool : primaryPool;
  if (pool.length < 2) {
    return { error: "Need at least 2 articles in the feed for Freshness Duel." };
  }

  // Offer a convergence duel periodically when multi-source convergent stories exist
  const convergentArticles = pool.filter((a) => (convergenceMap.get(a.id) || 1) >= 2);
  const singleArticles = pool.filter((a) => (convergenceMap.get(a.id) || 1) === 1);
  if (convergentArticles.length > 0 && singleArticles.length > 0 && roundNum % 3 === 2) {
    const a = convergentArticles[Math.floor(rng() * convergentArticles.length)];
    const b = singleArticles[Math.floor(rng() * singleArticles.length)];
    const pair = rng() > 0.5 ? [a, b] : [b, a];
    const cov0 = convergenceMap.get(pair[0].id) || 1;
    const cov1 = convergenceMap.get(pair[1].id) || 1;
    const winnerIdx = cov0 > cov1 ? 0 : 1;

    return {
      usedFallback: useFallback,
      isDuel: true,
      promptLabel: "Which story has wider multi-source convergence in this edition?",
      options: pair.map((item, idx) => ({
        value: String(idx),
        label: item.displayTitle || item.title,
        lang: item.lang || item.language || "",
        meta: `${item.source} · ${CATEGORY_LABELS[item.category] || item.category}`
      })),
      correctValue: String(winnerIdx),
      revealArticle: pair[winnerIdx],
      duelArticles: pair,
      explainCorrect: `Spot on — ${Math.max(cov0, cov1)} converging sources vs ${Math.min(cov0, cov1)} source.`,
      explainWrong: `Story ${winnerIdx === 0 ? "A" : "B"} had broader convergence (${Math.max(cov0, cov1)} sources vs ${Math.min(cov0, cov1)}).`
    };
  }

  // Standard freshness duel: find two distinct-age stories (>= 45 min apart)
  const shuffled = shuffleWithRng(pool, rng);
  let pair = null;
  for (let i = 0; i < Math.min(shuffled.length, 25) && !pair; i++) {
    for (let j = i + 1; j < Math.min(shuffled.length, 35); j++) {
      if (
        shuffled[i].source !== shuffled[j].source &&
        Math.abs(shuffled[i].minutesAgo - shuffled[j].minutesAgo) >= 45
      ) {
        pair = [shuffled[i], shuffled[j]];
        break;
      }
    }
  }

  if (!pair) {
    return { error: "Current stories share nearly identical timestamps for a Freshness Duel." };
  }

  const ordered = rng() > 0.5 ? pair : [pair[1], pair[0]];
  const winnerIdx = ordered[0].minutesAgo < ordered[1].minutesAgo ? 0 : 1;
  const winnerAge = formatRelativeTime(ordered[winnerIdx].minutesAgo);
  const runnerAge = formatRelativeTime(ordered[1 - winnerIdx].minutesAgo);

  return {
    usedFallback: useFallback,
    isDuel: true,
    promptLabel: "Which headline was published more recently?",
    options: ordered.map((item, idx) => ({
      value: String(idx),
      label: item.displayTitle || item.title,
      lang: item.lang || item.language || "",
      meta: `${item.source} · ${CATEGORY_LABELS[item.category] || item.category}`
    })),
    correctValue: String(winnerIdx),
    revealArticle: ordered[winnerIdx],
    duelArticles: ordered,
    explainCorrect: `Correct — published ${winnerAge} (vs ${runnerAge}).`,
    explainWrong: `Story ${winnerIdx === 0 ? "A" : "B"} is newer (${winnerAge} vs ${runnerAge}).`
  };
}

/**
 * Standalone controller for the "Daily games" panel.
 */
export function createDailyGamesController({ panelEl, triggerBtn, onOpenArticle, onCopyText }) {
  let isOpen = false;
  let activeMode = GAME_MODES[0].id;
  let roundCounter = 0;
  let currentRound = null;
  let answeredValue = null;
  let primaryPool = [];
  let fallbackPool = [];
  let convergenceMap = new Map();
  let editionKey = "";
  let activeWindow = getTwoHourEditionWindow();
  let windowTimerId = null;
  let scoreCopiedTimer = null;
  let score = loadGamesScore();

  function buildEditionFingerprint() {
    const first = fallbackPool[0];
    const last = fallbackPool[fallbackPool.length - 1];
    const fallbackDigest = first
      ? `${fallbackPool.length}:${first.id}:${first.publishedAt || ""}:${last?.id || ""}`
      : "empty";
    return `${editionKey || "local"}::${fallbackDigest}`;
  }

  function generateCurrentRound() {
    answeredValue = null;
    activeWindow = getTwoHourEditionWindow();
    const editionFingerprint = buildEditionFingerprint();
    const seed = hashSeed(`${activeWindow.slotKey}|${editionFingerprint}|${activeMode}|${roundCounter}`);
    const rng = mulberry32(seed);

    if (activeMode === "source-match") {
      currentRound = buildSourceMatchRound(primaryPool, fallbackPool, rng);
    } else if (activeMode === "lens-sort") {
      currentRound = buildLensSortRound(primaryPool, fallbackPool, rng);
    } else if (activeMode === "headline-gap") {
      currentRound = buildHeadlineGapRound(primaryPool, fallbackPool, rng);
    } else {
      currentRound = buildFreshnessDuelRound(
        primaryPool,
        fallbackPool,
        convergenceMap,
        roundCounter,
        rng
      );
    }
  }

  function syncWindowRollover() {
    const latest = getTwoHourEditionWindow();
    if (latest.slotKey !== activeWindow.slotKey) {
      activeWindow = latest;
      roundCounter = 0;
      generateCurrentRound();
      if (isOpen) {
        render();
      }
      return true;
    }
    return false;
  }

  function stopWindowTimer() {
    if (windowTimerId !== null) {
      window.clearInterval(windowTimerId);
      windowTimerId = null;
    }
  }

  function startWindowTimer() {
    stopWindowTimer();
    windowTimerId = window.setInterval(() => {
      if (isOpen) {
        syncWindowRollover();
      }
    }, 60000);
  }

  function render() {
    if (scoreCopiedTimer !== null) {
      window.clearTimeout(scoreCopiedTimer);
      scoreCopiedTimer = null;
    }
    if (!panelEl) return;
    panelEl.textContent = "";

    if (!isOpen) {
      panelEl.hidden = true;
      return;
    }
    panelEl.hidden = false;

    const header = document.createElement("div");
    header.className = "games-header";

    const titleWrap = document.createElement("div");
    titleWrap.className = "games-title-wrap";

    const title = document.createElement("h2");
    title.className = "games-title";
    title.textContent = "Daily games";

    const scoreSpan = document.createElement("span");
    scoreSpan.className = "games-score";
    scoreSpan.textContent = `Score ${score.correct}/${score.played} · Streak ${score.streak}`;

    const windowSpan = document.createElement("span");
    windowSpan.className = "games-window";
    windowSpan.textContent = activeWindow.label;

    titleWrap.append(title, scoreSpan, windowSpan);

    const headerActions = document.createElement("div");
    headerActions.className = "games-header-actions";

    const copyScoreBtn = document.createElement("button");
    copyScoreBtn.type = "button";
    copyScoreBtn.className = "games-action-btn";
    copyScoreBtn.textContent = "Copy score";
    copyScoreBtn.addEventListener("click", async () => {
      const shareText = `Trame247 Daily games · Score ${score.correct}/${score.played} · Streak ${score.streak} · ${activeWindow.label} · ${getCanonicalSiteUrl()}`;
      try {
        if (onCopyText) {
          await onCopyText(shareText);
        } else if (navigator.clipboard && window.isSecureContext) {
          await navigator.clipboard.writeText(shareText);
        }
        copyScoreBtn.textContent = "Copied";
        copyScoreBtn.classList.add("is-copied");
        if (scoreCopiedTimer) window.clearTimeout(scoreCopiedTimer);
        scoreCopiedTimer = window.setTimeout(() => {
          copyScoreBtn.textContent = "Copy score";
          copyScoreBtn.classList.remove("is-copied");
        }, 1800);
      } catch {
        // Ignore clipboard errors in restricted environments
      }
    });

    const newRoundBtn = document.createElement("button");
    newRoundBtn.type = "button";
    newRoundBtn.className = "games-action-btn";
    newRoundBtn.textContent = "New round";
    newRoundBtn.addEventListener("click", () => {
      if (!syncWindowRollover()) {
        roundCounter += 1;
        generateCurrentRound();
        render();
      }
    });

    const closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "games-close-btn";
    closeBtn.setAttribute("aria-label", "Close Daily games");
    closeBtn.textContent = "Close";
    closeBtn.addEventListener("click", () => {
      setOpen(false);
      if (triggerBtn) triggerBtn.focus();
    });

    headerActions.append(copyScoreBtn, newRoundBtn, closeBtn);
    header.append(titleWrap, headerActions);

    const tabs = document.createElement("div");
    tabs.className = "games-tabs";
    tabs.setAttribute("role", "tablist");
    tabs.setAttribute("aria-label", "Mini-game modes");

    for (const mode of GAME_MODES) {
      const tab = document.createElement("button");
      tab.type = "button";
      tab.className = mode.id === activeMode ? "games-tab is-active" : "games-tab";
      tab.setAttribute("role", "tab");
      tab.setAttribute("aria-selected", String(mode.id === activeMode));
      tab.textContent = mode.label;
      tab.addEventListener("click", () => {
        if (activeMode !== mode.id) {
          activeMode = mode.id;
          roundCounter = 0;
          generateCurrentRound();
          render();
        }
      });
      tabs.appendChild(tab);
    }

    const stage = document.createElement("div");
    stage.className = "games-stage";

    if (!currentRound || currentRound.error) {
      const msg = document.createElement("p");
      msg.className = "games-empty";
      msg.textContent = currentRound?.error || "Feed is still loading.";
      stage.appendChild(msg);
      panelEl.append(header, tabs, stage);
      return;
    }

    const promptRow = document.createElement("div");
    promptRow.className = "games-prompt-row";

    const promptEl = document.createElement("p");
    promptEl.className = "games-prompt";
    promptEl.textContent = currentRound.promptLabel;
    promptRow.appendChild(promptEl);

    if (currentRound.usedFallback) {
      const poolNote = document.createElement("span");
      poolNote.className = "games-pool-note";
      poolNote.textContent = "Using full edition (active filter too narrow)";
      promptRow.appendChild(poolNote);
    }

    stage.appendChild(promptRow);

    if (!currentRound.isDuel) {
      const quote = document.createElement("blockquote");
      quote.className = "games-headline";
      const headlineLang = normalizeLangAttr(
        currentRound.revealArticle?.lang || currentRound.revealArticle?.language
      );
      if (headlineLang) {
        quote.lang = headlineLang;
      }
      quote.textContent = currentRound.headline;
      stage.appendChild(quote);

      if (currentRound.hint) {
        const hintEl = document.createElement("p");
        hintEl.className = "games-hint";
        hintEl.textContent = currentRound.hint;
        stage.appendChild(hintEl);
      }
    }

    const optionsWrap = document.createElement("div");
    optionsWrap.className = currentRound.isDuel ? "games-options is-duel" : "games-options";

    for (let idx = 0; idx < currentRound.options.length; idx++) {
      const opt = currentRound.options[idx];
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "games-option-btn";

      if (answeredValue !== null) {
        btn.disabled = true;
        if (opt.value === currentRound.correctValue) {
          btn.classList.add("is-correct");
        } else if (opt.value === answeredValue) {
          btn.classList.add("is-wrong");
        }
      }

      if (currentRound.isDuel) {
        const labelSpan = document.createElement("span");
        labelSpan.className = "games-duel-title";
        const optLang = normalizeLangAttr(opt.lang);
        if (optLang) {
          labelSpan.lang = optLang;
        }
        labelSpan.textContent = `${idx === 0 ? "A" : "B"}. ${opt.label}`;

        const metaSpan = document.createElement("span");
        metaSpan.className = "games-duel-meta";
        metaSpan.textContent = opt.meta;

        btn.append(labelSpan, metaSpan);
      } else {
        btn.textContent = opt.label;
      }

      btn.addEventListener("click", () => {
        if (answeredValue !== null) return;
        answeredValue = opt.value;
        const isCorrect = opt.value === currentRound.correctValue;
        score.played += 1;
        if (isCorrect) {
          score.correct += 1;
          score.streak += 1;
        } else {
          score.streak = 0;
        }
        saveGamesScore(score);
        render();
      });

      optionsWrap.appendChild(btn);
    }

    stage.appendChild(optionsWrap);

    if (answeredValue !== null) {
      const feedback = document.createElement("div");
      feedback.className = "games-feedback";
      feedback.setAttribute("aria-live", "polite");

      const status = document.createElement("p");
      status.className =
        answeredValue === currentRound.correctValue
          ? "games-feedback-text is-correct"
          : "games-feedback-text is-wrong";
      status.textContent =
        answeredValue === currentRound.correctValue
          ? currentRound.explainCorrect
          : currentRound.explainWrong;

      feedback.appendChild(status);

      const revealUrl = currentRound.revealArticle
        ? sanitizeHttpUrl(currentRound.revealArticle.url)
        : null;
      if (currentRound.revealArticle && revealUrl) {
        const link = document.createElement("a");
        link.className = "games-reveal-link";
        link.href = revealUrl;
        link.target = "_blank";
        link.rel = "noopener";
        link.textContent = `Read on ${currentRound.revealArticle.source} ↗`;
        if (onOpenArticle) {
          link.addEventListener("click", () => onOpenArticle(currentRound.revealArticle));
        }
        feedback.appendChild(link);
      }

      stage.appendChild(feedback);
    }

    panelEl.append(header, tabs, stage);
  }

  function setOpen(nextOpen) {
    isOpen = Boolean(nextOpen);
    if (triggerBtn) {
      triggerBtn.setAttribute("aria-expanded", String(isOpen));
      triggerBtn.classList.toggle("is-active", isOpen);
    }
    if (isOpen) {
      if (!syncWindowRollover() && !currentRound) {
        generateCurrentRound();
      }
      startWindowTimer();
    } else {
      stopWindowTimer();
    }
    render();
  }

  if (typeof document !== "undefined") {
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden && isOpen) {
        syncWindowRollover();
      }
    });
  }

  return {
    isOpen: () => isOpen,
    toggle: () => setOpen(!isOpen),
    close: () => setOpen(false),
    getSummary: () => ({
      score: { ...score },
      windowLabel: activeWindow.label
    }),
    updatePools(nextPrimary, nextFallback, nextConvergenceMap, nextEditionKey) {
      primaryPool = Array.isArray(nextPrimary) ? nextPrimary : [];
      fallbackPool = Array.isArray(nextFallback) ? nextFallback : [];
      convergenceMap = nextConvergenceMap instanceof Map ? nextConvergenceMap : new Map();
      const prevEditionKey = editionKey;
      editionKey = typeof nextEditionKey === "string" ? nextEditionKey : "";
      const editionChanged = prevEditionKey !== "" && editionKey !== prevEditionKey;

      if (editionChanged) {
        roundCounter = 0;
      }
      if (isOpen && (answeredValue === null || editionChanged)) {
        generateCurrentRound();
        render();
      } else if ((!currentRound || editionChanged) && fallbackPool.length > 0) {
        generateCurrentRound();
      }
    }
  };
}
