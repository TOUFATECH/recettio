"use server";

// Actions serveur de l'espace « Mon compte » : préférences du profil (pseudo, régimes, allergies, langue)
// et suppression définitive du compte (droit à l'effacement, RGPD).
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { clientServeur } from "@/lib/supabase/serveur";
import { supprimerCompteDefinitivement, suppressionDisponible } from "@/lib/supabase/admin";
import { LIBELLES_ALLERGENES, REGIMES } from "@/lib/format";
import type { Regime } from "@/types/base";

/** Résultat d'une action de formulaire (useActionState) : null au départ. */
export type EtatCompte = null | { ok: true; message: string } | { ok: false; erreur: string };

const CODES_ALLERGENES = Object.keys(LIBELLES_ALLERGENES);

const SchemaProfil = z.object({
  pseudo: z.string().trim().min(2, "Ton pseudo doit faire au moins 2 caractères.").max(40, "Ton pseudo ne doit pas dépasser 40 caractères."),
  regimes: z.array(z.string().refine((r): r is Regime => (REGIMES as string[]).includes(r), "Régime inconnu.")).max(REGIMES.length),
  allergies: z.array(z.string().refine((a) => CODES_ALLERGENES.includes(a), "Allergène inconnu.")).max(CODES_ALLERGENES.length),
  // Seul le français est disponible pour l'instant (anglais et shimaoré arrivent bientôt).
  langue: z.literal("fr", { error: "Seul le français est disponible pour l'instant." }),
  consentement: z.boolean(),
});

/** Valeurs texte d'un champ multiple (cases à cocher), sans doublon. */
function valeurs(formData: FormData, nom: string): string[] {
  return [...new Set(formData.getAll(nom).filter((v): v is string => typeof v === "string"))];
}

/**
 * Enregistre les préférences du membre dans sa ligne `profils` (la RLS n'autorise que la sienne).
 * Régimes et allergies peuvent révéler des données de santé : consentement explicite exigé.
 */
export async function enregistrerProfil(_etat: EtatCompte, formData: FormData): Promise<EtatCompte> {
  const lus = SchemaProfil.safeParse({
    pseudo: formData.get("pseudo"),
    regimes: valeurs(formData, "regimes"),
    allergies: valeurs(formData, "allergies"),
    langue: formData.get("langue") ?? "fr",
    consentement: formData.get("consentement") === "oui",
  });
  if (!lus.success) return { ok: false, erreur: lus.error.issues[0]?.message ?? "Formulaire invalide." };
  const { pseudo, regimes, allergies, langue, consentement } = lus.data;
  if ((regimes.length > 0 || allergies.length > 0) && !consentement) {
    return { ok: false, erreur: "Coche la case d'accord pour enregistrer tes régimes et allergies (ou décoche-les tous)." };
  }

  const supabase = await clientServeur();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { ok: false, erreur: "Ta session a expiré : reconnecte-toi." };

  const { error } = await supabase.from("profils").update({ pseudo, regimes, allergies, langue }).eq("id", auth.user.id);
  if (error) return { ok: false, erreur: "Tes préférences n'ont pas pu être enregistrées. Réessaie." };
  revalidatePath("/", "layout"); // le pseudo s'affiche dans l'en-tête de toutes les pages
  return { ok: true, message: "Tes préférences sont enregistrées." };
}

/**
 * Supprime définitivement le compte du membre connecté, après confirmation « SUPPRIMER ».
 * 1. Ses recettes (pseudo visible) sont supprimées avec SES droits (RLS) ;
 * 2. ses photos et son compte sont supprimés avec la clé de service (lib/supabase/admin.ts) : profil, stock,
 *    courses, commandes, favoris et likes suivent par ON DELETE CASCADE ;
 * 3. déconnexion et redirection.
 */
export async function supprimerCompte(_etat: EtatCompte, formData: FormData): Promise<EtatCompte> {
  if (formData.get("confirmation") !== "SUPPRIMER") {
    return { ok: false, erreur: "Écris SUPPRIMER en majuscules pour confirmer." };
  }
  const supabase = await clientServeur();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { ok: false, erreur: "Ta session a expiré : reconnecte-toi." };
  if (!suppressionDisponible()) {
    return { ok: false, erreur: "Suppression momentanément indisponible, écris-nous et nous supprimerons ton compte." };
  }

  // Recettes du membre : sinon elles resteraient en ligne avec son pseudo (auteur_id passant à null).
  await supabase.from("recettes").delete().eq("auteur_id", auth.user.id);

  const resultat = await supprimerCompteDefinitivement(auth.user.id);
  if (resultat === "indisponible") return { ok: false, erreur: "Suppression momentanément indisponible, écris-nous et nous supprimerons ton compte." };
  if (resultat === "echec") return { ok: false, erreur: "La suppression n'a pas abouti. Réessaie, ou écris-nous si le problème continue." };

  // La session n'est plus valable : on efface les cookies localement.
  await supabase.auth.signOut({ scope: "local" });
  revalidatePath("/", "layout");
  redirect("/connexion?info=compte-supprime");
}
