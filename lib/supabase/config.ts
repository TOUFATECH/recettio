/**
 * Adresse et clé publique de la base Supabase de Recettio (auto-hébergée sur le VPS).
 * La clé « anon » est publique par conception : la sécurité repose sur les règles RLS de la base.
 */

/** Lit l'adresse et la clé publique ; une variable manquante est signalée par son nom. */
export function configSupabase(): { url: string; cle: string } {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const cle = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !cle) {
    throw new Error("Supabase : NEXT_PUBLIC_SUPABASE_URL ou NEXT_PUBLIC_SUPABASE_ANON_KEY manquante.");
  }
  return { url, cle };
}

/**
 * Sur le serveur, les appels à Supabase passent par le réseau Docker interne (SUPABASE_URL_INTERNE,
 * ex. http://rc-sb-envoy:8000) au lieu de ressortir par Internet et Cloudflare : plus rapide, et jamais
 * bloqué par les protections anti-robots de Cloudflare. L'adresse publique reste celle des cookies de session.
 */
export const fetchServeur: typeof fetch = (entree, init) => {
  const interne = process.env.SUPABASE_URL_INTERNE?.replace(/\/+$/, "");
  const publique = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/+$/, "");
  if (interne && publique) {
    const adresse = typeof entree === "string" ? entree : entree instanceof URL ? entree.href : entree.url;
    if (adresse.startsWith(publique + "/")) {
      const nouvelle = interne + adresse.slice(publique.length);
      // Une Request garde sa méthode, ses en-têtes et son corps ; seule l'adresse change.
      return fetch(entree instanceof Request ? new Request(nouvelle, entree) : nouvelle, init);
    }
  }
  return fetch(entree, init);
};
