# Trame247

Agrégateur d'actualités minimaliste, **100 % statique** et exécuté côté navigateur (HTML, CSS et JavaScript pur sans framework), conçu pour offrir une lecture calme sans serveur applicatif, sans base de données, sans compte utilisateur et sans coût d'infrastructure.

> **Domaine** : **Trame247** est associé au domaine `https://trame247.com/` (éditeur : **The App Lab**).

---

## 1. Positionnement & principes

- **Esthétique « paper-journal »** : palette papier chaleureuse (`#f5f4f0`), typographie éditoriale (`Source Serif 4`, `Plus Jakarta Sans`, `JetBrains Mono`), contraste sobre et hiérarchie aérée sans surcharge visuelle.
- **Équilibre éditorial 60/40 & trois angles complémentaires** :
  - **Habits** (*Habitudes*) : couverture régulière et sources de référence.
  - **Emerging** (*Nouveautés*) : signaux émergents, recherche, technologie et climat.
  - **Blind spots** (*Angles morts*) : enquêtes, territoires et sujets sous-médiatisés.
- **Représentation équitable des sources** : 120 flux RSS/Atom publics configurés dans `feeds.config.json` avec garantie de représentation minimale par flux (`minPerFeed: 1`) et plafonnement strict (`maxPerFeed: 4`, `maxArticles: 300`) pour éviter qu'un seul média ne monopolise le mur.
- **Zéro compte, zéro tracking, zéro coût serveur** : aucune collecte serveur, aucun cookie publicitaire, aucun appel API payant ; toutes les préférences et données locales restent dans le navigateur du lecteur (`localStorage` + `IndexedDB`).

---

## 2. Architecture & automatisation

### Stack & hébergement statique (Cloudflare Pages)
- **Entrée & build** : `index.html` + `src/styles/obsidian.css` + modules ES dans `src/js/`, compilés par Vite vers `dist/` (`wrangler.toml` configuré pour Cloudflare Pages).
- **Flux statique & repli hors-ligne** : `src/js/articles-data.js` charge `./data/articles.json` (généré en statique) et bascule automatiquement sur un jeu de démonstration intégré si le fichier est absent ou inaccessible.
- **URL canonique centralisée** : `getCanonicalSiteUrl()` dans `src/js/articles-data.js` lit `<link rel="canonical">` (validé par `sanitizeHttpUrl`, avec repli sur `window.location` puis `FALLBACK_CANONICAL_URL`) pour alimenter de manière cohérente le partage site (`main.js`), le digest d'édition et *Daily games* (`daily-games.js`).

### Pipeline automatisé sans serveur
- **Collecte RSS/Atom (`0 */2 * * *`)** : le workflow GitHub Actions `.github/workflows/update-feed.yml` s'exécute toutes les 2 heures (et à la demande via `workflow_dispatch`). Il lance `node scripts/build-feed.mjs --out public/data/articles.json` (plafond de 300 articles, déduplication et détection clickbait initiale).
- **Mise à jour automatique du sitemap** : après le build du flux dans GitHub Actions — et automatiquement à chaque `npm run build` (`node scripts/update-sitemap.mjs && vite build`) — `scripts/update-sitemap.mjs` met à jour `<lastmod>` (format `YYYY-MM-DD`, déduit de `generatedAt` dans `public/data/articles.json` avec repli sur la date UTC courante) dans `public/sitemap.xml` sans modifier l'URL canonique `<loc>`.
- **Publication conditionnelle** : le workflow GitHub Actions ne crée de commit que si `public/data/articles.json` ou `public/sitemap.xml` ont évolué.

### Arborescence du projet

```text
├── index.html                        # Coquille HTML5 statique, métadonnées SEO/OG, JSON-LD, <noscript>
├── feeds.config.json                 # Catalogue de 120 flux RSS/Atom publics (EN / FR)
├── package.json                      # Scripts npm (dev, build avec update-sitemap, build:feed, lint)
├── wrangler.toml                     # Configuration Cloudflare Pages (sortie dist/)
├── scripts/
│   ├── build-feed.mjs                # Collecteur RSS/Atom autonome (Node.js pur)
│   └── update-sitemap.mjs            # Mise à jour automatique de <lastmod> dans public/sitemap.xml
├── .github/workflows/
│   └── update-feed.yml               # Workflow planifié toutes les 2 h (cron 0 */2 * * *)
├── public/
│   ├── _headers                      # En-têtes sécurité, cache court JSON et noindex sur articles.json
│   ├── robots.txt                    # Règles d'exploration et référence Sitemap
│   ├── sitemap.xml                   # Sitemap canonique avec <lastmod> automatisé
│   ├── og-image.png                  # Visuel OpenGraph / Twitter 1200×630
│   ├── favicon.svg                   # Icône vectorielle Trame247
│   └── data/
│       └── articles.json             # Édition statique compilée (300 articles max)
└── src/
    ├── styles/obsidian.css           # Thème paper-journal, grille 5 paliers, règles <= 359 px
    └── js/
        ├── main.js                   # Orchestration UI, filtres, digest, raccourcis clavier
        ├── ui.js                     # Rendu DOM pur sans innerHTML, Essential read, badges d'accès
        ├── local-ai.js               # Convergence, Mode Calme, regroupement doublons, classement local
        ├── local-drawer.js           # Persistance localStorage/IndexedDB, validation, export/import JSON
        ├── daily-games.js            # 4 mini-jeux locaux synchronisés sur la fenêtre de 2 h
        ├── articles-data.js          # Chargement JSON, sanitisation URL/dates, getCanonicalSiteUrl()
        └── ads-config.js             # Structure réservée pour sponsors futurs (désactivée en V1)
```

---

## 3. Langues & flux

- **Interface unifiée en anglais (`<html lang="en">`)** : navigation, filtres, tiroir local, *Daily games* et textes de méthodologie sont rédigés en anglais pour une audience internationale homogène.
- **Articles conservés dans leur langue d'origine** : le catalogue actif combine **90 flux anglophones (`en`)** et **30 flux francophones (`fr`)**, sans traduction automatique dénaturant les titres. Chaque titre, extrait, élément de cluster, encart *Essential read*, lien *Read later* et question *Daily games* reçoit un attribut `lang` normalisé (`normalizeLangAttr`) fidèle à la langue de l'article.
- **Extension multilingue en réserve (`es`)** : le schéma de `feeds.config.json`, la normalisation dans `src/js/articles-data.js` et le rendu `lang` dynamique permettent d'ajouter ultérieurement une sélection de sources hispanophones (`es`) en réserve sans refonte applicative.

---

## 4. Fonctionnalités & transparence

- **Grille responsive à 5 paliers** : passage progressif de 1 colonne (`< 600 px`, avec adaptations dédiées sous `359 px` sans débordement) à 2 colonnes (`>= 600 px`), 3 colonnes (`>= 900 px`) et 4 colonnes (`>= 1200 px`), avec défilement progressif plafonné à 300 articles.
- **Encart « Essential read »** : met en avant en tête de mur le sujet présentant la plus forte convergence multi-sources (ou l'article le plus récent en repli), avec affichage par défaut des 2 premières sources et bouton inline `+N` / `Less` accessible (`aria-expanded`).
- **Calm Mode & regroupement local** : adoucissement côté client des titres sensationnalistes (`computeClickbaitScore` / `calmHeadline`) et regroupement local des doublons inter-sources sous forme de liste dépliable.
- **Tiroir local & Read later** : sauvegarde d'articles (`Read later`), indicateurs locaux, export/import JSON et réinitialisation confirmée en deux étapes. Tous les enregistrements restaurés ou importés sont durcis côté client (`sanitizeHttpUrl` pour les URLs `http:`/`https:`, listes blanches `ALLOWED_CATEGORIES` / `ALLOWED_LOCALES` / `ALLOWED_SORT_MODES` avec repli `DEFAULT_PREFS`, contrôle strict des valeurs `minutesAgo`).
- **Rétention & partage léger** :
  - **Copy digest** : copie en un clic d'un récapitulatif texte de la fenêtre de 2 h (top convergence *Essential read*, lien et score *Daily games* si disponible).
  - **Share Trame247** : partage natif Web Share API ou copie du lien canonique via le bouton dédié (`#1F4E78`).
  - **Daily games** : 4 mini-jeux 100 % client (*Source Match*, *Lens Sort*, *Headline Gap*, *Freshness Duel*) recalés sur le cycle de 2 heures, avec suivi local de score et de série.
- **Transparence éditoriale & signaux** :
  - Badges indicatifs **`Paywall`** et **`Metered`** sur certaines sources connues (et mention **`Access (indicative): Usually open`** dans la fiche d'identité cliquable de chaque source), formulés à titre purement indicatif sans garantie contractuelle.
  - Temps de lecture estimé (`X min read`), badge **`New`** depuis la dernière visite et ligne de transparence d'édition (âge du flux, fenêtre UTC 2 h, nombre de sources).
- **Raccourcis clavier** : `J` / `K` pour naviguer entre les cartes, `?` pour afficher/masquer l'aide rapide, `Esc` pour fermer tiroirs, modales ou jeux.

---

## 5. SEO, monétisation & passation

### Socle SEO technique en place
- **Exploration & en-têtes** : `public/robots.txt` autorise l'indexation du site tout en excluant `/data/articles.json`, et `public/_headers` applique `X-Robots-Tag: noindex` uniquement sur `/data/articles.json` (aucun `noindex` sur `index.html` ou `/og-image.png`), avec `Referrer-Policy: strict-origin-when-cross-origin` cohérent avec les liens sortants `rel="noopener"`.
- **Métadonnées & données structurées** : balises `robots`, `<link rel="canonical">`, OpenGraph complet (`og:url`, `og:site_name`, `og:locale` `en_US`, `og:locale:alternate` `fr_FR`, `og:image` `public/og-image.png` 1200×630), Twitter Card (`summary_large_image`), Schema.org JSON-LD (`WebSite` + `CollectionPage`) et bloc `<noscript>` décrivant sobrement la méthodologie d'édition.
- **Sitemap dynamique statique** : `public/sitemap.xml` maintenu à jour à chaque build via `scripts/update-sitemap.mjs`.

### Monétisation & sponsors en réserve
- **Zéro publicité active en V1** : `src/js/ads-config.js` maintient `enabled: false` et ne modifie pas le flux éditorial.
- **Emplacements hors flux en réserve** : l'architecture permet d'activer ultérieurement un emplacement sponsorisé sobre ou un lien media kit hors grille d'articles (sans tracker tiers ni script intrusif), afin de préserver l'esthétique *paper-journal* et le contrat de confidentialité.

### Checklist avant rebranding final (`.com`) et passation

1. **Vérifier le domaine (`trame247.com`)** :
   - Vérifier `https://trame247.com/` dans `index.html` (`<link rel="canonical">`, `og:url`, `og:image`, `twitter:image` et JSON-LD `WebSite` / `CollectionPage`), `public/robots.txt` (`Sitemap:`), `public/sitemap.xml` (`<loc>`) et `FALLBACK_CANONICAL_URL` dans `src/js/articles-data.js`.
   - Vérifier `name` dans `wrangler.toml` et la liaison du domaine personnalisé.
2. **Vérifier l'identité éditeur & contact** :
   - Vérifier `The App Lab` et `theapplab2026@gmail.com` dans `index.html` (JSON-LD, modale *About & Privacy / Sources*, modale *Legal Notice & Terms*) et le `USER_AGENT` dans `scripts/build-feed.mjs`.
3. **Vérifier le pipeline & les flux** :
   - Contrôler `feeds.config.json` (et activer d'éventuels flux supplémentaires, ex. `es`), exécuter `npm run build:feed` puis `npm run build` et `npm run lint`.
   - Vérifier sur le dépôt cible que GitHub Actions dispose des droits `contents: write` pour le workflow `.github/workflows/update-feed.yml`.
