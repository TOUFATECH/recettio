/**
 * Client Supabase dans le navigateur (composants « use client ») : envoi de photos de recettes,
 * actions instantanées. La session est partagée avec le serveur par les cookies.
 */
import { createBrowserClient } from "@supabase/ssr";

/** Client unique par onglet (créé à la première demande). */
let client: ReturnType<typeof createBrowserClient> | undefined;

/** Renvoie le client Supabase du navigateur. */
export function clientNavigateur() {
  if (!client) {
    // Les variables NEXT_PUBLIC_ sont intégrées au moment de la construction du site.
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
    const cle = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
    client = createBrowserClient(url, cle);
  }
  return client;
}
