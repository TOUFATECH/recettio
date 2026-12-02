/**
 * Lecture d'une recette par son slug, partagée par la fiche, le pas-à-pas et la modification.
 * Mise en cache le temps d'une requête (generateMetadata et la page ne lisent la base qu'une fois).
 */
import "server-only";
import { cache } from "react";
import { z } from "zod";
import { clientServeur } from "@/lib/supabase/serveur";
import type { Recette } from "@/types/base";

/** Forme d'un slug valide (même règle que la contrainte de la table recettes). */
const SchemaSlug = z.string().max(120).regex(/^[a-z0-9]+(-[a-z0-9]+)*$/);

/** Renvoie la recette visible par le visiteur (RLS : les recettes privées d'autrui sont invisibles), ou null. */
export const chargerRecette = cache(async (slug: string): Promise<Recette | null> => {
  const lu = SchemaSlug.safeParse(slug);
  if (!lu.success) return null;
  const supabase = await clientServeur();
  const { data } = await supabase.from("recettes").select("*").eq("slug", lu.data).maybeSingle<Recette>();
  if (!data) return null;
  // etapes est un JSON libre en base : on ne garde que les étapes bien formées.
  const etapes = Array.isArray(data.etapes) ? data.etapes.filter((e) => e && typeof e.texte === "string") : [];
  return { ...data, etapes, a_preparer: data.a_preparer ?? [] };
});
