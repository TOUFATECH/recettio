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
