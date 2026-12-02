/**
 * Client Supabase côté serveur (Server Components, Server Actions, routes API).
 * La session du membre est lue dans les cookies : chaque requête s'exécute avec SES droits (RLS).
 */
import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { configSupabase, fetchServeur } from "./config";

/** Crée un client Supabase lié aux cookies de la requête en cours. */
export async function clientServeur() {
  const magasin = await cookies();
  const { url, cle } = configSupabase();
  return createServerClient(url, cle, {
    global: { fetch: fetchServeur }, // réseau interne du VPS
    cookies: {
      getAll: () => magasin.getAll(),
      setAll: (liste) => {
        try {
          for (const { name, value, options } of liste) magasin.set(name, value, options);
        } catch {
          // Appelé depuis un Server Component : écriture impossible, le proxy rafraîchit déjà la session.
        }
      },
    },
  });
}
