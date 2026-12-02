/**
 * Validation des adresses de retour (« suite ») après connexion ou clic sur un lien reçu par e-mail :
 * seuls les chemins internes du site sont acceptés (pas de redirection vers un autre site).
 */

/**
 * Renvoie le chemin s'il est interne (commence par « / » mais pas par « // » ni « /\ »), sinon null.
 * « //exemple.com » serait compris par le navigateur comme un autre site : refusé.
 */
export function cheminInterne(valeur: unknown): string | null {
  if (typeof valeur !== "string") return null;
  const chemin = valeur.trim();
  if (chemin.length === 0 || chemin.length > 500) return null;
  if (!chemin.startsWith("/") || chemin.startsWith("//") || chemin.startsWith("/\\")) return null;
  // Caractères de contrôle (retours à la ligne…) : refusés, ils servent à contourner les filtres.
  if (/[\u0000-\u001f\u007f]/.test(chemin)) return null;
  return chemin;
}

/** Adresse publique du site, pour les liens envoyés par e-mail (sans « / » final). */
export function urlSite(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL ?? "https://recettio.toufatech.com").replace(/\/+$/, "");
}
