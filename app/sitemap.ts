// app/sitemap.ts : /sitemap.xml = pages publiques de seo/mots-cles.json + toutes les recettes publiées.
import type { MetadataRoute } from "next";
import { createClient } from "@supabase/supabase-js";
import { pagesIndexables, urlDuSite } from "../lib/seo";
import { fetchServeur } from "../lib/supabase/config";

/** Régénéré au plus toutes les heures : les nouvelles recettes y apparaissent sans redéployer. */
export const revalidate = 3600;

/** Liste des adresses déclarées aux moteurs de recherche. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const fixes = pagesIndexables.map((chemin) => ({ url: new URL(chemin, urlDuSite).href, lastModified: new Date() }));
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const cle = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !cle) return fixes;
  try {
    // Client anonyme : seules les recettes publiées sont lisibles (RLS).
    const supabase = createClient(url, cle, { auth: { persistSession: false }, global: { fetch: fetchServeur } });
    const { data } = await supabase.from("recettes").select("slug, modifie_le").eq("publiee", true).limit(5000);
    const recettes = (data ?? []).map((r: { slug: string; modifie_le: string }) => ({
      url: new URL(`/recettes/${r.slug}`, urlDuSite).href,
      lastModified: new Date(r.modifie_le),
    }));
    return [...fixes, ...recettes];
  } catch {
    return fixes; // base indisponible pendant la construction : le sitemap sera complet au prochain passage
  }
}
