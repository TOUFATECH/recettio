"use server";

// Action serveur de la page des résultats : créer une recette avec l'IA à partir des produits et de l'envie,
// l'enregistrer comme recette privée du membre, vérifier ses régimes et allergènes, puis l'ouvrir.
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { genererRecette, iaDisponible } from "@/lib/ia";
import { estRegime, LIBELLES_ALLERGENES, versSlug } from "@/lib/format";
import { clientServeur } from "@/lib/supabase/serveur";
import type { Regime } from "@/types/base";

/** Résultat de l'action (en cas de succès, le membre est redirigé vers sa nouvelle recette). */
export type ResultatGeneration = { ok: true; message: string } | { ok: false; erreur: string };

/** Découpe une liste séparée par des virgules (champ caché du formulaire). */
const liste = (max: number) =>
  z
    .string()
    .max(max * 90)
    .transform((t) => t.split(",").map((x) => x.trim()).filter(Boolean));

/** Champs envoyés par le formulaire « Crée-la avec l'IA ». */
const SchemaDemande = z.object({
  produits: liste(40).pipe(z.array(z.string().max(80)).max(40)),
  envie: z.string().trim().max(300),
  regimes: liste(6).transform((r) => r.filter(estRegime)),
  exclusions: liste(20).pipe(z.array(z.string().max(80)).max(20)),
  portions: z.coerce.number().int().min(1).max(50),
});

/** Forme comparable d'un nom (sans accents ni majuscules) pour repérer un ingrédient exclu. */
const comparable = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/œ/g, "oe").replace(/æ/g, "ae").trim();

/**
 * Vrai si le nom d'ingrédient contient le mot exclu en début de mot :
 * « Œufs » contient « oeuf », mais « Bœuf » ne le contient pas.
 */
function contientMot(nom: string, exclu: string): boolean {
  const echappe = exclu.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(^|[^a-z0-9])${echappe}`).test(nom);
}

/** 4 caractères aléatoires (a-z, 0-9) ajoutés au slug pour le rendre unique. */
function suffixeAleatoire(): string {
  const alphabet = "abcdefghijklmnopqrstuvwxyz0123456789";
  const octets = crypto.getRandomValues(new Uint8Array(4));
  return Array.from(octets, (o) => alphabet[o % alphabet.length]).join("");
}

/**
 * Génère une recette avec l'IA, l'enregistre (privée, source « ia ») et redirige vers sa page.
 * Utilisable avec useActionState : (état précédent, données du formulaire).
 */
export async function genererEtEnregistrer(_avant: ResultatGeneration | null, formulaire: FormData): Promise<ResultatGeneration> {
  const lu = SchemaDemande.safeParse({
    produits: formulaire.get("produits") ?? "",
    envie: formulaire.get("envie") ?? "",
    regimes: formulaire.get("regimes") ?? "",
    exclusions: formulaire.get("exclusions") ?? "",
    portions: formulaire.get("portions") ?? "4",
  });
  if (!lu.success) return { ok: false, erreur: "Demande invalide : reviens à la liste de tes produits et réessaie." };
  const demande = lu.data;
  if (demande.produits.length === 0 && !demande.envie) {
    return { ok: false, erreur: "Indique au moins un produit ou une envie." };
  }

  const supabase = await clientServeur();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { ok: false, erreur: "Connecte-toi pour créer une recette avec l'IA." };
  if (!iaDisponible()) return { ok: false, erreur: "La création de recettes par l'IA n'est pas encore activée." };

  // Quota du jour (compté en base, sous la RLS du membre).
  const max = Number(process.env.IA_QUOTA_RECETTE ?? 15);
  const { data: permis, error: erreurQuota } = await supabase.rpc("reserver_ia", { p_type: "recette", p_max: Number.isFinite(max) ? max : 15 });
  if (erreurQuota) return { ok: false, erreur: "Impossible de vérifier ton quota. Réessaie." };
  if (permis !== true) return { ok: false, erreur: "Tu as atteint ton nombre de recettes IA pour aujourd'hui. Reviens demain !" };

  // Allergies du profil (codes réglementaires) et catalogue d'ingrédients (noms à reprendre tels quels).
  const [{ data: profil }, { data: catalogue }] = await Promise.all([
    supabase.from("profils").select("allergies").eq("id", auth.user.id).maybeSingle<{ allergies: string[] }>(),
    supabase.from("ingredients").select("nom").limit(1000),
  ]);
  const allergies = profil?.allergies ?? [];
  const regimes: Regime[] = demande.regimes;

  let recette;
  try {
    recette = await genererRecette({
      produits: demande.produits,
      envie: demande.envie,
      regimes,
      exclusions: [...allergies.map((a) => LIBELLES_ALLERGENES[a] ?? a), ...demande.exclusions],
      portions: demande.portions,
      catalogue: ((catalogue ?? []) as { nom: string }[]).map((i) => i.nom),
    });
  } catch (e) {
    return { ok: false, erreur: e instanceof Error ? e.message : "L'IA n'a pas pu créer la recette. Réessaie." };
  }

  // Enregistrement de la recette (privée) ; nouvel essai de slug en cas de collision très improbable.
  const ligne = {
    titre: recette.titre,
    description: recette.description,
    origine: recette.origine,
    categorie: recette.categorie,
    temps_min: recette.temps_min,
    difficulte: recette.difficulte,
    portions: recette.portions,
    etapes: recette.etapes,
    a_preparer: recette.a_preparer,
    auteur_id: auth.user.id,
    source: "ia" as const,
    publiee: false,
  };
  let slug = "";
  let recetteId: string | null = null;
  for (let essai = 0; essai < 2 && !recetteId; essai += 1) {
    slug = `${versSlug(recette.titre)}-${suffixeAleatoire()}`;
    const { data, error } = await supabase.from("recettes").insert({ ...ligne, slug }).select("id").single<{ id: string }>();
    if (data) recetteId = data.id;
    else if (error?.code !== "23505") break; // autre erreur que « slug déjà pris » : inutile de réessayer
  }
  if (!recetteId) return { ok: false, erreur: "La recette n'a pas pu être enregistrée. Réessaie." };

  /** Supprime la recette en cas d'échec (ses ingrédients partent avec elle). */
  const annuler = async () => {
    await supabase.from("recettes").delete().eq("id", recetteId);
  };

  const { error: erreurIngredients } = await supabase.from("recette_ingredients").insert(
    recette.ingredients.map((i, ordre) => ({ recette_id: recetteId, nom: i.nom, quantite: i.quantite, unite: i.unite, optionnel: i.optionnel, ordre })),
  );
  if (erreurIngredients) {
    await annuler();
    return { ok: false, erreur: "La recette n'a pas pu être enregistrée. Réessaie." };
  }

  // Régimes et allergènes recalculés par la base à partir des ingrédients : la seule source fiable.
  const { data: calcul } = await supabase.from("recettes").select("regimes, allergenes").eq("id", recetteId).single<{ regimes: string[]; allergenes: string[] }>();
  const exclusionsTexte = demande.exclusions.map(comparable).filter((e) => e.length > 1);
  const respecte =
    calcul !== null &&
    regimes.every((r) => calcul.regimes.includes(r)) &&
    !calcul.allergenes.some((a) => allergies.includes(a)) &&
    !recette.ingredients.some((i) => exclusionsTexte.some((e) => contientMot(comparable(i.nom), e)));
  if (!respecte) {
    await annuler();
    return { ok: false, erreur: "La recette proposée ne respectait pas tes contraintes, réessaie." };
  }

  revalidatePath("/mes-recettes");
  redirect(`/recettes/${slug}`);
}
