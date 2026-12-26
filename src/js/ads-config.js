/**
 * Trame247 — Configuration d'emplacements futurs (V1 : zéro publicité active)
 * Structure conservée propre et inactive pour une éventuelle mise à jour ultérieure.
 */

export const ADS_CONFIG = Object.freeze({
  enabled: false,
  slots: []
});

/**
 * Retourne null en V1 : aucun encart ni script publicitaire n'est injecté.
 */
export function renderAdSlotPlaceholder(_index) {
  if (!ADS_CONFIG.enabled) {
    return null;
  }
  return null;
}
