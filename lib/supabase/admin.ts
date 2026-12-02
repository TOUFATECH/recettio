/**
 * Suppression définitive d'un compte (droit à l'effacement, RGPD) avec la clé de service Supabase.
 * SEUL endroit du site autorisé à lire SUPABASE_SERVICE_ROLE_KEY ; le client « administrateur » n'est pas exporté.
 */
import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { fetchServeur } from "./config";

/** Résultat de la suppression : faite, impossible faute de configuration, ou échec. */
export type ResultatSuppression = "supprime" | "indisponible" | "echec";

/** Bucket des photos de recettes des membres (un dossier par identifiant de membre). */
const BUCKET_PHOTOS = "recettes";

/**
 * Client avec la clé de service, ou null si la variable n'est pas configurée.
 * Ce client ignore les règles RLS : il ne sert qu'à supprimerCompteDefinitivement ci-dessous.
 */
function clientAdmin(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const cle = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !cle) return null;
  // Pas de session persistée ni de rafraîchissement : client éphémère, le temps d'une requête.
  return createClient(url, cle, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }, global: { fetch: fetchServeur } });
}

/** Vrai si la suppression de compte est configurée (sinon : « Suppression momentanément indisponible »). */
export function suppressionDisponible(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
}

/**
 * Supprime le compte `id` : d'abord ses photos de recettes (dossier `<id>/` du bucket, que la RLS ne permet pas
 * de lister au membre lui-même), puis l'utilisateur Auth. Profil, stock, courses, commandes, favoris et likes
 * suivent par ON DELETE CASCADE. L'identifiant doit venir de la session vérifiée (auth.getUser()), jamais du formulaire.
 */
export async function supprimerCompteDefinitivement(id: string): Promise<ResultatSuppression> {
  const admin = clientAdmin();
  if (!admin) return "indisponible";

  // Photos : on liste par paquets de 1000 (au plus 10 tours) et on supprime ; un échec ici ne bloque pas l'effacement du compte.
  for (let tour = 0; tour < 10; tour++) {
    const { data: fichiers } = await admin.storage.from(BUCKET_PHOTOS).list(id, { limit: 1000 });
    const chemins = (fichiers ?? []).filter((f) => f.id !== null).map((f) => `${id}/${f.name}`);
    if (chemins.length === 0) break;
    const { error } = await admin.storage.from(BUCKET_PHOTOS).remove(chemins);
    if (error) break;
  }

  const { error } = await admin.auth.admin.deleteUser(id);
  return error ? "echec" : "supprime";
}
