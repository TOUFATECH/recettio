/**
 * Limite des analyses de photo pour les visiteurs non connectés : 3 par jour et par adresse IP.
 * Gardée en mémoire du serveur (remise à zéro au redémarrage) : un garde-fou contre les abus, pas une facturation.
 */
import "server-only";

/** Nombre d'analyses de photo permises par jour à un visiteur anonyme. */
export const LIMITE_PHOTOS_ANONYME = 3;

/** Durée d'une fenêtre de comptage : 24 heures. */
const FENETRE_MS = 24 * 60 * 60 * 1000;

/** Au-delà de ce nombre d'adresses suivies, les plus anciennes sont oubliées (mémoire bornée). */
const MAX_ENTREES = 10_000;

/** Compteur d'une adresse : nombre d'analyses et début de la fenêtre. */
type Compteur = { nombre: number; debut: number };

/** Compteurs par adresse IP (Map : l'ordre d'insertion permet d'oublier les plus anciennes). */
const compteurs = new Map<string, Compteur>();

/** Dernier nettoyage complet, pour ne pas parcourir la table à chaque requête. */
let dernierNettoyage = 0;

/** Supprime les compteurs dont la fenêtre est terminée (au plus une fois par minute). */
function nettoyer(maintenant: number): void {
  if (maintenant - dernierNettoyage < 60_000 && compteurs.size < MAX_ENTREES) return;
  dernierNettoyage = maintenant;
  for (const [ip, c] of compteurs) {
    if (maintenant - c.debut >= FENETRE_MS) compteurs.delete(ip);
  }
  // Table encore trop grande (attaque) : on oublie les entrées les plus anciennes.
  while (compteurs.size >= MAX_ENTREES) {
    const premiere = compteurs.keys().next();
    if (premiere.done) break;
    compteurs.delete(premiere.value);
  }
}

/**
 * Adresse IP du visiteur, lue dans les en-têtes posés par l'hébergeur (x-forwarded-for, puis x-real-ip).
 * La première adresse de x-forwarded-for est celle du visiteur ; « inconnue » regroupe les cas sans en-tête.
 */
export function adresseIp(entetes: Headers): string {
  // Le site n'est joignable que par le tunnel Cloudflare : « cf-connecting-ip » y est posé par Cloudflare
  // et ne peut pas être imité par le visiteur, contrairement au premier élément de x-forwarded-for.
  const cloudflare = entetes.get("cf-connecting-ip")?.trim();
  if (cloudflare) return cloudflare.slice(0, 64);
  const transmise = entetes.get("x-forwarded-for")?.split(",")[0]?.trim();
  const reelle = entetes.get("x-real-ip")?.trim();
  return (transmise || reelle || "inconnue").slice(0, 64);
}

/**
 * Réserve une analyse pour cette adresse. Renvoie true si elle est permise (et la compte),
 * false si la limite du jour est atteinte.
 */
export function reserverAnalyseAnonyme(ip: string, maintenant = Date.now()): boolean {
  nettoyer(maintenant);
  const actuel = compteurs.get(ip);
  if (!actuel || maintenant - actuel.debut >= FENETRE_MS) {
    compteurs.delete(ip); // réinsertion en fin de Map : l'entrée redevient « récente »
    compteurs.set(ip, { nombre: 1, debut: maintenant });
    return true;
  }
  if (actuel.nombre >= LIMITE_PHOTOS_ANONYME) return false;
  actuel.nombre += 1;
  return true;
}
