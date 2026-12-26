/**
 * Trame247 — Jeu de données éditorial fictif réaliste (V1 statique)
 * Réparti sur Habitudes, Nouveautés et Angles morts, extensible jusqu'à 300 articles par édition.
 */

export const MAX_ARTICLES_PER_REFRESH = 300;

export const CATEGORY_LABELS = Object.freeze({
  all: "All stories",
  habitudes: "Habits",
  nouveautes: "Emerging",
  "angles-morts": "Blind spots"
});

const BASE_ARTICLES = [
  // --- HABITUDES (lecture régulière, sujets et sources familiers) ---
  {
    id: "hab-01",
    category: "habitudes",
    title: "Réseau électrique européen : les batteries stationnaires atteignent 18 GW raccordés",
    excerpt: "Les opérateurs de transport confirment une hausse nette des capacités de stockage à l'échelle des postes sources pour lisser les pointes hivernales.",
    source: "Cahiers d'Énergie",
    country: "EU",
    lang: "fr",
    localeGroup: "EU-multi",
    topics: ["énergie", "réseau", "batteries"],
    minutesAgo: 28,
    clusterHint: "eu-grid-storage",
    url: "https://example.org/cahiers-energie/batteries-stationnaires-18gw"
  },
  {
    id: "hab-02",
    category: "habitudes",
    title: "CHOC : Cette faille sur les batteries du réseau européen pourrait TOUT bloquer cet hiver !!",
    calmTitle: "Stockage électrique européen : les opérateurs ajustent les seuils de sécurité hivernale",
    excerpt: "Trois gestionnaires nationaux harmonisent leurs protocoles de délestage automatique à la suite d'un audit technique mené à Bruxelles.",
    source: "Éclair Info",
    country: "FR",
    lang: "fr",
    localeGroup: "FR-fr",
    topics: ["énergie", "réseau", "batteries"],
    minutesAgo: 42,
    clusterHint: "eu-grid-storage",
    url: "https://example.org/eclair-info/batteries-reseau-europeen"
  },
  {
    id: "hab-03",
    category: "habitudes",
    title: "European grid operators align winter dispatch rules for 18 GW battery fleet",
    excerpt: "Updated balancing protocols coordinate utility-scale storage responses across France, Germany, and the Benelux corridor.",
    source: "Continental Brief",
    country: "EU",
    lang: "en",
    localeGroup: "EU-multi",
    topics: ["énergie", "réseau", "batteries"],
    minutesAgo: 55,
    clusterHint: "eu-grid-storage",
    url: "https://example.org/continental-brief/eu-grid-battery-dispatch"
  },
  {
    id: "hab-04",
    category: "habitudes",
    title: "Budget municipal : les métropoles françaises réduisent leur dette à taux variable",
    excerpt: "Les directions financières privilégient désormais les emprunts à taux fixe sur quinze ans pour sécuriser les chantiers de transport.",
    source: "Les Échos Industriels",
    country: "FR",
    lang: "fr",
    localeGroup: "FR-fr",
    topics: ["économie", "collectivités", "transport"],
    minutesAgo: 64,
    url: "https://example.org/echos-industriels/budget-municipal-taux-fixe"
  },
  {
    id: "hab-05",
    category: "habitudes",
    title: "Trains de nuit : quatre nouvelles liaisons transfrontalières confirmées pour le printemps",
    excerpt: "Les opérateurs ferroviaires publient les sillons horaires reliant Lyon, Zurich, Milan et Hambourg avec du matériel rénové.",
    source: "Revue Urbaine",
    country: "FR",
    lang: "fr",
    localeGroup: "FR-fr",
    topics: ["mobilité", "ferroviaire", "europe"],
    minutesAgo: 85,
    clusterHint: "night-trains-spring",
    url: "https://example.org/revue-urbaine/trains-de-nuit-printemps"
  },
  {
    id: "hab-06",
    category: "habitudes",
    title: "Liaisons ferroviaires nocturnes : les CFF et la SNCF détaillent l'horaire Zurich-Lyon",
    excerpt: "La coopération bilatérale prévoit six rotations hebdomadaires et un système de réservation unifié dès avril.",
    source: "Le Temps Technique",
    country: "CH",
    lang: "fr",
    localeGroup: "CH-BE-CA-fr",
    topics: ["mobilité", "ferroviaire", "suisse"],
    minutesAgo: 94,
    clusterHint: "night-trains-spring",
    url: "https://example.org/temps-technique/horaire-zurich-lyon"
  },
  {
    id: "hab-07",
    category: "habitudes",
    title: "Logement locatif : le calendrier des rénovations thermiques ajusté en copropriété",
    excerpt: "Les syndics disposent d'un délai supplémentaire pour voter les plans pluriannuels de travaux dans les immeubles antérieurs à 1975.",
    source: "La Gazette Civique",
    country: "FR",
    lang: "fr",
    localeGroup: "FR-fr",
    topics: ["logement", "rénovation", "réglementation"],
    minutesAgo: 112,
    url: "https://example.org/gazette-civique/renovation-copropriete"
  },
  {
    id: "hab-08",
    category: "habitudes",
    title: "Logiciels libres dans les administrations : bilan annuel des migrations bureautiques",
    excerpt: "Plusieurs ministères et régions publient leurs économies de licences et les difficultés rencontrées sur les macros héritées.",
    source: "Atelier Numérique",
    country: "FR",
    lang: "fr",
    localeGroup: "FR-fr",
    topics: ["numérique", "logiciel libre", "administration"],
    minutesAgo: 130,
    url: "https://example.org/atelier-numerique/bilan-logiciels-libres"
  },
  {
    id: "hab-09",
    category: "habitudes",
    title: "Hydroélectricité québécoise : les niveaux de retenue retrouvent leur moyenne décennale",
    excerpt: "Les précipitations d'automne permettent de reconstituer les réserves avant la pointe hivernale de chauffage.",
    source: "Cahier Boréal",
    country: "CA",
    lang: "fr",
    localeGroup: "CH-BE-CA-fr",
    topics: ["énergie", "hydroélectricité", "québec"],
    minutesAgo: 148,
    url: "https://example.org/cahier-boreal/niveaux-hydro-quebec"
  },
  {
    id: "hab-10",
    category: "habitudes",
    title: "Semi-conducteurs européens : les lignes pilotes de Grenoble et Louvain montent en cadence",
    excerpt: "Les centres de recherche livrent leurs premiers lots de plaques gravées en basse consommation pour l'automobile.",
    source: "Le Courrier Technique",
    country: "BE",
    lang: "fr",
    localeGroup: "CH-BE-CA-fr",
    topics: ["industrie", "semi-conducteurs", "recherche"],
    minutesAgo: 165,
    url: "https://example.org/courrier-technique/semi-conducteurs-grenoble-louvain"
  },
  {
    id: "hab-11",
    category: "habitudes",
    title: "Central banks pause rate adjustments as industrial inventory cycles stabilize",
    excerpt: "Quarterly manufacturing surveys across OECD economies point to steadier order books and moderating input costs.",
    source: "Civic Ledger",
    country: "INTL",
    lang: "en",
    localeGroup: "INTL-en",
    topics: ["économie", "industrie", "banques"],
    minutesAgo: 185,
    url: "https://example.org/civic-ledger/central-banks-inventory-cycles"
  },
  {
    id: "hab-12",
    category: "habitudes",
    title: "INCROYABLE : Vos tickets de caisse papier vont disparaître PLUS VITE que prévu !!",
    calmTitle: "Commerce de détail : généralisation progressive du reçu numérique sur demande",
    excerpt: "Une enquête sectorielle montre que deux tiers des enseignes alimentaires proposent désormais l'envoi ou le refus systématique du ticket.",
    source: "Radar Conso",
    country: "FR",
    lang: "fr",
    localeGroup: "FR-fr",
    topics: ["commerce", "consommation", "numérique"],
    minutesAgo: 205,
    url: "https://example.org/radar-conso/ticket-caisse-numerique"
  },
  {
    id: "hab-13",
    category: "habitudes",
    title: "Bibliothèques municipales : fréquentation en hausse de 14 % chez les moins de 25 ans",
    excerpt: "Les espaces de travail calme et le prêt d'outils numériques attirent un public étudiant et actif renouvelé.",
    source: "Feuillets Publics",
    country: "FR",
    lang: "fr",
    localeGroup: "FR-fr",
    topics: ["culture", "société", "éducation"],
    minutesAgo: 225,
    url: "https://example.org/feuillets-publics/bibliotheques-frequentation"
  },
  {
    id: "hab-14",
    category: "habitudes",
    title: "Fret maritime : les tarifs conteneurs entre Asie et Europe reviennent sous leur moyenne 2024",
    excerpt: "L'arrivée de nouveaux porte-conteneurs au méthanol détend la pression sur les lignes commerciales principales.",
    source: "Horizons Maritimes",
    country: "EU",
    lang: "fr",
    localeGroup: "EU-multi",
    topics: ["économie", "maritime", "logistique"],
    minutesAgo: 245,
    url: "https://example.org/horizons-maritimes/tarifs-conteneurs-asie-europe"
  },
  {
    id: "hab-15",
    category: "habitudes",
    title: "Nordic grid interconnectors record lowest curtailment rate in five years",
    excerpt: "Improved cross-border forecasting between Norway, Sweden, and Denmark reduced wasted wind output during autumn storms.",
    source: "Nordic Dispatch",
    country: "EU",
    lang: "en",
    localeGroup: "EU-multi",
    topics: ["énergie", "éolien", "europe"],
    minutesAgo: 265,
    url: "https://example.org/nordic-dispatch/nordic-interconnectors-curtailment"
  },

  // --- NOUVEAUTÉS (sujets émergents ou découvertes hors routine) ---
  {
    id: "nou-01",
    category: "nouveautes",
    title: "Ordinateurs portables RISC-V : une première série modulaire livrée aux développeurs",
    excerpt: "Équipée de cartes mères remplaçables et d'un micrologiciel intégralement ouvert, cette machine vise les ateliers d'ingénierie.",
    source: "Atelier Numérique",
    country: "FR",
    lang: "fr",
    localeGroup: "FR-fr",
    topics: ["matériel", "risc-v", "open-source"],
    minutesAgo: 19,
    clusterHint: "riscv-laptop-release",
    url: "https://example.org/atelier-numerique/portables-riscv-modulaires"
  },
  {
    id: "nou-02",
    category: "nouveautes",
    title: "Open-hardware RISC-V workstation ships with repairable chassis and open firmware",
    excerpt: "Early production batches reach independent Linux maintainers with full schematics published under permissive licensing.",
    source: "Silicon Commons",
    country: "INTL",
    lang: "en",
    localeGroup: "INTL-en",
    topics: ["matériel", "risc-v", "open-source"],
    minutesAgo: 34,
    clusterHint: "riscv-laptop-release",
    url: "https://example.org/silicon-commons/riscv-workstation-ships"
  },
  {
    id: "nou-03",
    category: "nouveautes",
    title: "VOUS N'ALLEZ PAS CROIRE ce nouvel ordinateur sans puce Intel ni Apple !!",
    calmTitle: "Architecture RISC-V : un portable modulaire s'ouvre au grand public technique",
    excerpt: "Une petite équipe européenne assemble des portables réparables autour de processeurs libres à faible consommation.",
    source: "Buzz Tech Quotidien",
    country: "FR",
    lang: "fr",
    localeGroup: "FR-fr",
    topics: ["matériel", "risc-v", "open-source"],
    minutesAgo: 49,
    clusterHint: "riscv-laptop-release",
    url: "https://example.org/buzz-tech/ordinateur-risc-v"
  },
  {
    id: "nou-04",
    category: "nouveautes",
    title: "Béton bas-carbone à base de laitier activé : un pont expérimental inauguré près de Liège",
    excerpt: "Les capteurs intégrés dans le tablier mesureront durant cinq ans la tenue mécanique et la résistance au gel de cette formulation.",
    source: "Bâtir Sobre",
    country: "BE",
    lang: "fr",
    localeGroup: "CH-BE-CA-fr",
    topics: ["matériaux", "construction", "climat"],
    minutesAgo: 71,
    url: "https://example.org/batir-sobre/pont-beton-laitier-liege"
  },
  {
    id: "nou-05",
    category: "nouveautes",
    title: "Acoustique urbaine : des capteurs passifs cartographient la biodiversité nocturne des parcs",
    excerpt: "Sans enregistrer la voix humaine, des micro-stations analysent localement les chants d'oiseaux et d'orthoptères en ville.",
    source: "Observatoire Climat",
    country: "FR",
    lang: "fr",
    localeGroup: "FR-fr",
    topics: ["biodiversité", "ville", "capteurs"],
    minutesAgo: 98,
    url: "https://example.org/observatoire-climat/acoustique-biodiversite-parcs"
  },
  {
    id: "nou-06",
    category: "nouveautes",
    title: "Batteries sodium-ion : première flotte de bus urbains déployée en climat froid à Montréal",
    excerpt: "Le choix du sodium vise à maintenir la capacité de charge sous -20 °C sans recourir au lithium ni au cobalt.",
    source: "Cahier Boréal",
    country: "CA",
    lang: "fr",
    localeGroup: "CH-BE-CA-fr",
    topics: ["batteries", "mobilité", "chimie"],
    minutesAgo: 122,
    url: "https://example.org/cahier-boreal/bus-sodium-ion-montreal"
  },
  {
    id: "nou-07",
    category: "nouveautes",
    title: "Astronomie : un réseau de télescopes amateurs détecte trois exoplanètes en transit long",
    excerpt: "Grâce à une coordination automatisée entre observatoires associatifs, les courbes de lumière ont été validées en observatoire pro.",
    source: "Ciel & Mesure",
    country: "CH",
    lang: "fr",
    localeGroup: "CH-BE-CA-fr",
    topics: ["science", "astronomie", "collaboration"],
    minutesAgo: 141,
    url: "https://example.org/ciel-mesure/exoplanetes-reseau-amateur"
  },
  {
    id: "nou-08",
    category: "nouveautes",
    title: "Soil microbiome atlas reveals unexpected fungal resilience after crop rotation",
    excerpt: "Five-year field trials across 40 European farms document faster organic nitrogen recovery without synthetic inputs.",
    source: "Field & Data",
    country: "EU",
    lang: "en",
    localeGroup: "EU-multi",
    topics: ["agriculture", "sols", "science"],
    minutesAgo: 170,
    url: "https://example.org/field-data/soil-microbiome-atlas"
  },
  {
    id: "nou-09",
    category: "nouveautes",
    title: "Imprimerie : des encres végétales décolorables simplifient le recyclage du papier journal",
    excerpt: "Une papeterie vosgienne réduit de 30 % sa consommation d'eau et de soude lors de l'étape de désencrage.",
    source: "Les Échos Industriels",
    country: "FR",
    lang: "fr",
    localeGroup: "FR-fr",
    topics: ["industrie", "recyclage", "papier"],
    minutesAgo: 192,
    url: "https://example.org/echos-industriels/encres-decolorables-vosges"
  },
  {
    id: "nou-10",
    category: "nouveautes",
    title: "CATASTROPHE ou MIRACLE ? Cette algue bretonne va BOULEVERSER l'emballage !!",
    calmTitle: "Matériaux marins : une coopérative bretonne teste des films d'emballage à base d'algues",
    excerpt: "Compostables en quelques semaines en conditions domestiques, ces films visent d'abord le conditionnement de produits secs.",
    source: "Tendance Futur",
    country: "FR",
    lang: "fr",
    localeGroup: "FR-fr",
    topics: ["matériaux", "océan", "emballage"],
    minutesAgo: 214,
    url: "https://example.org/tendance-futur/emballage-algue-bretonne"
  },
  {
    id: "nou-11",
    category: "nouveautes",
    title: "Coopératives de calcul partagé : des communes chauffent leurs piscines via des micro-serveurs",
    excerpt: "Des baies informatiques immergées installées en sous-sol récupèrent 90 % de l'énergie thermique pour l'eau sanitaire.",
    source: "Revue Urbaine",
    country: "FR",
    lang: "fr",
    localeGroup: "FR-fr",
    topics: ["numérique", "chaleur fatale", "communes"],
    minutesAgo: 238,
    url: "https://example.org/revue-urbaine/micro-serveurs-piscines"
  },
  {
    id: "nou-12",
    category: "nouveautes",
    title: "Passive radiative cooling films lower warehouse roof temperatures by 7°C in trials",
    excerpt: "Ceramic-polymer coatings reflect solar spectrum and emit infrared heat through the atmospheric window without electricity.",
    source: "Pacific Tech Review",
    country: "INTL",
    lang: "en",
    localeGroup: "INTL-en",
    topics: ["climat", "matériaux", "bâtiment"],
    minutesAgo: 259,
    url: "https://example.org/pacific-tech/radiative-cooling-warehouses"
  },
  {
    id: "nou-13",
    category: "nouveautes",
    title: "Musique : des luthiers européens modélisent les bois alternatifs au palissandre menacé",
    excerpt: "Des essais acoustiques à l'aveugle valident l'usage du poirier torréfié et du cormier pour les touches de guitare et violoncelle.",
    source: "Cahiers d'Artisanat",
    country: "FR",
    lang: "fr",
    localeGroup: "FR-fr",
    topics: ["culture", "artisanat", "forêt"],
    minutesAgo: 280,
    url: "https://example.org/cahiers-artisanat/lutherie-bois-alternatifs"
  },

  // --- ANGLES MORTS (sujets importants peu couverts dans les habitudes ou l'actualité dominante) ---
  {
    id: "ang-01",
    category: "angles-morts",
    title: "Nappes phréatiques profondes : pourquoi la recharge hivernale reste inégale sous les calcaires",
    excerpt: "Au-delà des pluies de surface, les hydrogéologues alertent sur l'imperméabilisation des sols agricoles tassés qui freine l'infiltration.",
    source: "Observatoire Climat",
    country: "FR",
    lang: "fr",
    localeGroup: "FR-fr",
    topics: ["eau", "hydrogéologie", "sols"],
    minutesAgo: 24,
    clusterHint: "aquifer-recharge-gap",
    url: "https://example.org/observatoire-climat/nappes-phreatiques-calcaires"
  },
  {
    id: "ang-02",
    category: "angles-morts",
    title: "Hydrologie : les forages profonds du Bassin parisien montrent un déficit cumulé sur dix ans",
    excerpt: "Une synthèse des agences de l'eau souligne l'écart grandissant entre pluviométrie mesurée et niveau réel des aquifères captifs.",
    source: "Monde Rural",
    country: "FR",
    lang: "fr",
    localeGroup: "FR-fr",
    topics: ["eau", "hydrogéologie", "territoires"],
    minutesAgo: 51,
    clusterHint: "aquifer-recharge-gap",
    url: "https://example.org/monde-rural/deficit-aquiferes-captifs"
  },
  {
    id: "ang-03",
    category: "angles-morts",
    title: "Câbles sous-marins : le vieillissement silencieux des répéteurs posés au début des années 2000",
    excerpt: "Près d'un quart des artères transatlantiques approchent de leur fin de vie nominale alors que les navires câbliers restent en nombre limité.",
    source: "Horizons Maritimes",
    country: "INTL",
    lang: "fr",
    localeGroup: "EU-multi",
    topics: ["infrastructures", "câbles", "maritime"],
    minutesAgo: 77,
    url: "https://example.org/horizons-maritimes/vieillissement-cables-sous-marins"
  },
  {
    id: "ang-04",
    category: "angles-morts",
    title: "Médecine rurale : le coût caché de la fermeture des petits laboratoires d'analyses de proximité",
    excerpt: "L'allongement des délais de prélèvement à domicile pèse sur le suivi des maladies chroniques dans les cantons isolés.",
    source: "Monde Rural",
    country: "FR",
    lang: "fr",
    localeGroup: "FR-fr",
    topics: ["santé", "territoires", "services publics"],
    minutesAgo: 103,
    url: "https://example.org/monde-rural/laboratoires-analyses-proximite"
  },
  {
    id: "ang-05",
    category: "angles-morts",
    title: "Archives numériques publiques : la perte silencieuse des formats bureautiques des années 1990",
    excerpt: "Des chercheurs en archivistique documentent l'illisibilité croissante des délibérations municipales sauvegardées sur supports obsolètes.",
    source: "Feuillets Publics",
    country: "CH",
    lang: "fr",
    localeGroup: "CH-BE-CA-fr",
    topics: ["archives", "patrimoine", "numérique"],
    minutesAgo: 129,
    url: "https://example.org/feuillets-publics/perte-archives-numeriques"
  },
  {
    id: "ang-06",
    category: "angles-morts",
    title: "Uninspected small bridges carry rising heavy-freight loads across secondary European roads",
    excerpt: "Engineering audits in six regions warn that rural masonry viaducts lack automated strain monitoring despite heavier agricultural machinery.",
    source: "Infrastructure Watch",
    country: "EU",
    lang: "en",
    localeGroup: "EU-multi",
    topics: ["infrastructures", "ponts", "transport"],
    minutesAgo: 155,
    url: "https://example.org/infrastructure-watch/secondary-road-bridges-audit"
  },
  {
    id: "ang-07",
    category: "angles-morts",
    title: "Transformateurs haute tension : des délais de livraison portés à 36 mois freinent le raccordement",
    excerpt: "La concentration mondiale sur quelques fournisseurs d'acier magnétique ralentit l'entretien courant des postes électriques.",
    source: "Cahiers d'Énergie",
    country: "FR",
    lang: "fr",
    localeGroup: "FR-fr",
    topics: ["énergie", "industrie", "approvisionnement"],
    minutesAgo: 176,
    url: "https://example.org/cahiers-energie/delais-transformateurs-haute-tension"
  },
  {
    id: "ang-08",
    category: "angles-morts",
    title: "Pollinisateurs nocturnes : l'impact sous-estimé de l'éclairage LED blanc froid sur les cultures",
    excerpt: "Des essais agronomiques montrent une baisse de nouaison de 18 % dans les vergers bordés de zones d'activités éclairées la nuit.",
    source: "Observatoire Climat",
    country: "BE",
    lang: "fr",
    localeGroup: "CH-BE-CA-fr",
    topics: ["biodiversité", "agriculture", "éclairage"],
    minutesAgo: 198,
    url: "https://example.org/observatoire-climat/pollinisateurs-nocturnes-led"
  },
  {
    id: "ang-09",
    category: "angles-morts",
    title: "Maintenance des ascenseurs en HLM : pénurie silencieuse de techniciens qualifiés",
    excerpt: "Les bailleurs sociaux signalent des délais de remise en service doublés en raison du manque de pièces multi-marques et de main-d'œuvre.",
    source: "La Gazette Civique",
    country: "FR",
    lang: "fr",
    localeGroup: "FR-fr",
    topics: ["logement", "métiers", "maintenance"],
    minutesAgo: 219,
    url: "https://example.org/gazette-civique/maintenance-ascenseurs-penurie"
  },
  {
    id: "ang-10",
    category: "angles-morts",
    title: "Sand dredging bottlenecks threaten coastal dike maintenance in low-lying deltas",
    excerpt: "Municipal engineers report acute shortages of coarse marine aggregate required for routine flood-barrier reinforcement.",
    source: "Civic Ledger",
    country: "INTL",
    lang: "en",
    localeGroup: "INTL-en",
    topics: ["climat", "littoral", "matériaux"],
    minutesAgo: 241,
    url: "https://example.org/civic-ledger/sand-dredging-coastal-dikes"
  },
  {
    id: "ang-11",
    category: "angles-morts",
    title: "SCANDALE CACHÉ : Personne ne parle de ces canalisations qui fuient partout en France !!",
    calmTitle: "Réseaux d'eau potable : un cinquième des conduites rurales attend son renouvellement",
    excerpt: "Le taux de fuite dépasse 35 % dans plusieurs syndicats intercommunaux faute d'ingénierie dédiée pour monter les dossiers d'aide.",
    source: "Alerte Territoires",
    country: "FR",
    lang: "fr",
    localeGroup: "FR-fr",
    topics: ["eau", "communes", "infrastructures"],
    minutesAgo: 268,
    url: "https://example.org/alerte-territoires/renouvellement-canalisations-eau"
  },
  {
    id: "ang-12",
    category: "angles-morts",
    title: "Traduction scientifique : l'effacement progressif des revues de recherche en langue française",
    excerpt: "Des universitaires soulignent la difficulté de maintenir un vocabulaire technique précis dans les disciplines médicales et juridiques.",
    source: "Feuillets Publics",
    country: "CA",
    lang: "fr",
    localeGroup: "CH-BE-CA-fr",
    topics: ["science", "langue", "édition"],
    minutesAgo: 295,
    url: "https://example.org/feuillets-publics/revues-recherche-francophones"
  }
];

// Modèles éditoriaux pour étendre proprement le flux jusqu'au plafond de 300 articles par édition
const EXPANSION_THEMES = {
  habitudes: [
    {
      titleTpl: "Réseaux de chaleur urbains : {region} étend son raccordement aux quartiers nord",
      excerpt: "Les travaux de voirie programmés sur douze mois doivent alimenter plusieurs groupes scolaires et logements collectifs via la géothermie.",
      source: "Revue Urbaine",
      topics: ["énergie", "ville", "chaleur"]
    },
    {
      titleTpl: "Transports régionaux : ajustement des fréquences cadencées autour de {region}",
      excerpt: "Les autorités organisatrices publient les taux de ponctualité trimestriels et renforcent les correspondances aux heures creuses.",
      source: "Les Échos Industriels",
      topics: ["mobilité", "ferroviaire", "territoires"]
    },
    {
      titleTpl: "Filière bois-construction : les scieries de {region} investissent dans le séchage solaire",
      excerpt: "La demande en charpente lamellée-collée locale pousse les coopératives forestières à moderniser leurs équipements de tri.",
      source: "Monde Rural",
      topics: ["industrie", "forêt", "construction"]
    },
    {
      titleTpl: "Regional port logistics: {region} terminals adopt shore-power berths for ferries",
      excerpt: "Port authorities report measurable reductions in auxiliary diesel emissions during overnight vessel turnarounds.",
      source: "Nordic Dispatch",
      lang: "en",
      localeGroup: "EU-multi",
      topics: ["maritime", "énergie", "logistique"]
    },
    {
      titleTpl: "Cybersécurité des PME : les retours d'expérience sur la sauvegarde hors-ligne en {region}",
      excerpt: "Les chambres consulaires recensent une adoption plus rapide des plans de reprise d'activité simples après les campagnes de sensibilisation.",
      source: "Atelier Numérique",
      topics: ["numérique", "sécurité", "économie"]
    }
  ],
  nouveautes: [
    {
      titleTpl: "Stockage thermique sur briques réfractaires : premier pilote industriel en {region}",
      excerpt: "Le dispositif stocke l'électricité excédentaire sous forme de chaleur à haute température pour les fours agroalimentaires.",
      source: "Cahiers d'Énergie",
      topics: ["énergie", "industrie", "innovation"]
    },
    {
      titleTpl: "Cartographie ouverte : des volontaires relèvent l'accessibilité piétonne dans {region}",
      excerpt: "Les données collectées sur le terrain alimentent directement les calculateurs d'itinéraires destinés aux personnes à mobilité réduite.",
      source: "Atelier Numérique",
      topics: ["mobilité", "open-source", "société"]
    },
    {
      titleTpl: "Bio-based insulation panels from hemp shiv pass acoustic tests in {region}",
      excerpt: "Independent laboratories certify thermal inertia and moisture buffering performance for timber-frame retrofits.",
      source: "Field & Data",
      lang: "en",
      localeGroup: "INTL-en",
      topics: ["matériaux", "bâtiment", "agriculture"]
    },
    {
      titleTpl: "Dépollution des friches : des plantes hyper-accumulatrices testées sur un site de {region}",
      excerpt: "Le suivi agronomique sur trois saisons montre une baisse mesurable des métaux lourds dans les horizons superficiels.",
      source: "Observatoire Climat",
      topics: ["sols", "biodiversité", "science"]
    },
    {
      titleTpl: "Micro-réseaux DC basse tension : expérimentation dans un lycée technique de {region}",
      excerpt: "L'alimentation directe de l'éclairage et des postes informatiques depuis les panneaux solaires limite les pertes de conversion.",
      source: "Le Courrier Technique",
      topics: ["énergie", "éducation", "matériel"]
    }
  ],
  "angles-morts": [
    {
      titleTpl: "Assainissement non collectif : le retard silencieux des contrôles dans {region}",
      excerpt: "Faute de techniciens en nombre suffisant, plusieurs intercommunalités peinent à suivre la remise aux normes des installations anciennes.",
      source: "Monde Rural",
      topics: ["eau", "communes", "infrastructures"]
    },
    {
      titleTpl: "Pénurie de pièces détachées : le parc de matériel médical reconditionné de {region} sous tension",
      excerpt: "Les ateliers biomédicaux hospitaliers alertent sur les composants propriétaires qui empêchent le maintien en service d'appareils robustes.",
      source: "La Gazette Civique",
      topics: ["santé", "réparabilité", "approvisionnement"]
    },
    {
      titleTpl: "Underground stormwater basins in {region} face rising siltation maintenance costs",
      excerpt: "Municipal drainage audits show sediment accumulation outpacing annual cleaning budgets across mid-sized towns.",
      source: "Infrastructure Watch",
      lang: "en",
      localeGroup: "EU-multi",
      topics: ["eau", "infrastructures", "ville"]
    },
    {
      titleTpl: "Enseignement professionnel : la disparition discrète des ateliers de chaudronnerie en {region}",
      excerpt: "Alors que les carnets de commandes industriels restent fournis, la fermeture de sections faute d'enseignants fragilise la relève.",
      source: "Les Échos Industriels",
      topics: ["métiers", "éducation", "industrie"]
    },
    {
      titleTpl: "Débits d'étiage des petits affluents : l'absence de stations de mesure dans {region}",
      excerpt: "La majorité des cours d'eau secondaires échappe encore à un suivi continu, compliquant les arrêtés de gestion de l'eau.",
      source: "Observatoire Climat",
      topics: ["eau", "climat", "territoires"]
    }
  ]
};

const REGIONS_POOL = [
  { name: "Auvergne-Rhône-Alpes", country: "FR", lang: "fr", localeGroup: "FR-fr" },
  { name: "Bretagne", country: "FR", lang: "fr", localeGroup: "FR-fr" },
  { name: "Grand Est", country: "FR", lang: "fr", localeGroup: "FR-fr" },
  { name: "Nouvelle-Aquitaine", country: "FR", lang: "fr", localeGroup: "FR-fr" },
  { name: "Wallonie", country: "BE", lang: "fr", localeGroup: "CH-BE-CA-fr" },
  { name: "Romandie", country: "CH", lang: "fr", localeGroup: "CH-BE-CA-fr" },
  { name: "Estrie", country: "CA", lang: "fr", localeGroup: "CH-BE-CA-fr" },
  { name: "Northern Jutland", country: "EU", lang: "en", localeGroup: "EU-multi" },
  { name: "Upper Silesia", country: "EU", lang: "en", localeGroup: "EU-multi" },
  { name: "Pacific Northwest", country: "INTL", lang: "en", localeGroup: "INTL-en" }
];

/**
 * Construit un flux complet plafonné à MAX_ARTICLES_PER_REFRESH (300) articles.
 * @param {number} maxItems
 * @param {number} editionSeed
 */
export function buildEditionArticles(maxItems = MAX_ARTICLES_PER_REFRESH, editionSeed = 1) {
  const cappedMax = Math.min(Math.max(1, maxItems), MAX_ARTICLES_PER_REFRESH);
  const offsetMinutes = (editionSeed - 1) * 7;

  const curated = BASE_ARTICLES.map((item, idx) => ({
    ...item,
    url: null,
    minutesAgo: item.minutesAgo + (idx % 3 === 0 ? 0 : offsetMinutes % 25)
  }));

  const articles = [...curated];
  const categories = ["habitudes", "nouveautes", "angles-morts"];

  let seq = 0;
  while (articles.length < cappedMax) {
    const cat = categories[(seq + editionSeed) % categories.length];
    const tplList = EXPANSION_THEMES[cat];
    const tpl = tplList[(seq + editionSeed * 3) % tplList.length];

    // Choisir une région cohérente avec la langue du modèle si spécifiée
    const candidateRegions = tpl.lang === "en"
      ? REGIONS_POOL.filter((r) => r.lang === "en")
      : REGIONS_POOL.filter((r) => r.lang === "fr");
    const region = candidateRegions[(seq * 7 + editionSeed) % candidateRegions.length];

    const idNum = articles.length + 1;
    const title = tpl.titleTpl.replace("{region}", region.name);

    articles.push({
      id: `ed${editionSeed}-${cat.slice(0, 3)}-${idNum}`,
      category: cat,
      title,
      excerpt: tpl.excerpt,
      source: tpl.source,
      country: region.country,
      lang: tpl.lang || region.lang,
      localeGroup: tpl.localeGroup || region.localeGroup,
      topics: tpl.topics,
      minutesAgo: 310 + seq * 14 + (editionSeed % 5) * 3,
      url: null
    });
    seq += 1;
  }

  return articles.slice(0, cappedMax);
}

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
 * En production, un échec retourne un état "unavailable" explicite (jamais de données démo
 * répétitives ni de liens example.org), sauf si allowDemoFallback est activé explicitement.
 */
export async function loadArticlesFeed({
  url = DEFAULT_ARTICLES_JSON_URL,
  maxItems = MAX_ARTICLES_PER_REFRESH,
  editionSeed = 1,
  allowDemoFallback = false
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

  if (allowDemoFallback) {
    return {
      articles: buildEditionArticles(cappedMax, editionSeed),
      generatedAt: null,
      sourceType: "demo",
      url: null,
      error: lastError
    };
  }

  return {
    articles: [],
    generatedAt: null,
    sourceType: "unavailable",
    url,
    error: lastError
  };
}

