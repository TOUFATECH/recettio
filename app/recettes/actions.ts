"use server";

// Actions serveur des recettes : likes, favoris, ajout à la liste de courses, création, modification,
// suppression et publication. La sécurité réelle est assurée par les règles RLS de la base.
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { clientServeur } from "@/lib/supabase/serveur";
import { versSlug } from "@/lib/format";
import {
  classer, comparable, versIngredientFiche, COLONNES_INGREDIENTS,
  type IngredientFiche, type LigneIngredientBase, type ProduitDuStock,
} from "@/components/recettes/ingredients";

/** Résultat d'une action : succès avec un message (et des précisions), ou erreur lisible (et erreurs par champ). */
export type ResultatAction =
  | { ok: true; message: string; actif?: boolean; slug?: string }
  | { ok: false; erreur: string; champs?: Record<string, string> };

/** Données envoyées par le formulaire de recette (nombres en texte : ils sont lus et vérifiés ici). */
export type DonneesRecette = {
  titre: string;
  description: string;
  origine: string;
  categorie: string;
  temps_min: string;
  difficulte: string;
  portions: string;
  image_url: string | null;
  ingredients: { nom: string; quantite: string; unite: string; optionnel: boolean }[];
  etapes: { texte: string; minuteur_min: string }[];
  a_preparer: string[];
  publiee: boolean;
};

const SchemaId = z.uuid();

/** Texte vide → null, « 0,5 » → 0.5, sinon nombre (NaN refusé par z.number). */
const enNombre = (v: unknown): unknown => {
  if (typeof v !== "string") return v;
  const t = v.trim().replace(",", ".");
  return t === "" ? null : Number(t);
};

/** Règles du formulaire de recette (mêmes limites que les contraintes de la table recettes). */
const SchemaRecette = z.object({
  titre: z.string().trim().min(3, "Le titre doit faire au moins 3 caractères.").max(120, "Titre trop long (120 caractères au plus)."),
  description: z.string().trim().max(600, "Description trop longue (600 caractères au plus)."),
  origine: z.string().trim().max(60, "Origine trop longue (60 caractères au plus)."),
  categorie: z.enum(["entree", "plat", "dessert", "petit-dejeuner", "accompagnement", "boisson"], "Choisis une catégorie."),
  temps_min: z.preprocess(enNombre, z.number("Indique le temps en minutes.").int("Temps en minutes entières.").min(1, "Au moins 1 minute.").max(1440, "24 heures au plus.")),
  difficulte: z.enum(["facile", "moyen", "difficile"], "Choisis une difficulté."),
  portions: z.preprocess(enNombre, z.number("Indique le nombre de personnes.").int("Nombre entier de personnes.").min(1, "Au moins 1 personne.").max(50, "50 personnes au plus.")),
  // Adresse vérifiée ensuite par photoAutorisee (dossier du membre, ou photo inchangée).
  image_url: z.string().trim().max(500).nullable(),
  ingredients: z
    .array(
      z.object({
        nom: z.string().trim().min(1, "Écris le nom de l'ingrédient.").max(80, "Nom trop long (80 caractères au plus)."),
        quantite: z.preprocess(enNombre, z.number("Quantité invalide (ex. 250 ou 0,5).").positive("La quantité doit être positive.").max(100000, "Quantité trop grande.").nullable()),
        unite: z.string().trim().max(20, "Unité trop longue (20 caractères au plus)."),
        optionnel: z.boolean(),
      }),
    )
    .min(1, "Ajoute au moins un ingrédient.")
    .max(60, "60 ingrédients au plus."),
  etapes: z
    .array(
      z.object({
        texte: z.string().trim().min(3, "Décris cette étape.").max(1000, "Étape trop longue (1000 caractères au plus)."),
        minuteur_min: z.preprocess(enNombre, z.number("Minuteur invalide (en minutes).").positive("Le minuteur doit être positif.").max(600, "10 heures au plus.").nullable()),
      }),
    )
    .min(1, "Ajoute au moins une étape.")
    .max(40, "40 étapes au plus."),
  a_preparer: z.array(z.string().trim().max(200, "Texte trop long (200 caractères au plus).")).max(10, "10 préparations au plus."),
  publiee: z.boolean(),
});

/** Recette validée, prête à être enregistrée. */
type RecetteValidee = z.infer<typeof SchemaRecette>;

/** Client Supabase du membre et son identifiant (null si personne n'est connecté). */
async function membreConnecte() {
  const supabase = await clientServeur();
  const { data } = await supabase.auth.getUser();
  return { supabase, userId: data.user?.id ?? null };
}

/** Début des adresses publiques des photos du membre dans le bucket « recettes ». */
function prefixePhotos(userId: string): string {
  return `${process.env.NEXT_PUBLIC_SUPABASE_URL ?? ""}/storage/v1/object/public/recettes/${userId}/`;
}

/** Chemin de la photo dans le bucket si elle est dans le dossier du membre, sinon null (photo du catalogue…). */
function cheminPhotoDuMembre(imageUrl: string | null, userId: string): string | null {
  const prefixe = prefixePhotos(userId);
  if (!imageUrl || !process.env.NEXT_PUBLIC_SUPABASE_URL || !imageUrl.startsWith(prefixe)) return null;
  return `${userId}/${decodeURIComponent(imageUrl.slice(prefixe.length))}`;
}

/** Erreurs Zod → { "ingredients.0.nom": "message" } (premier message de chaque champ). */
function erreursParChamp(erreur: z.ZodError): Record<string, string> {
  const champs: Record<string, string> = {};
  for (const probleme of erreur.issues) {
    const cle = probleme.path.map(String).join(".") || "formulaire";
    if (!(cle in champs)) champs[cle] = probleme.message;
  }
  return champs;
}

/** Colonnes de la table recettes écrites à partir du formulaire. */
function colonnesRecette(d: RecetteValidee) {
  return {
    titre: d.titre,
    description: d.description,
    origine: d.origine,
    categorie: d.categorie,
    temps_min: d.temps_min,
    difficulte: d.difficulte,
    portions: d.portions,
    image_url: d.image_url,
    // Le minuteur est saisi en minutes ; la base le garde en secondes (mode pas-à-pas).
    etapes: d.etapes.map((e) => (e.minuteur_min ? { texte: e.texte, minuteur_s: Math.round(e.minuteur_min * 60) } : { texte: e.texte })),
    a_preparer: d.a_preparer.filter((t) => t.length > 0),
    publiee: d.publiee,
  };
}

/** Lignes de recette_ingredients (l'ingrédient du catalogue est rattaché par un trigger de la base). */
function lignesIngredients(recetteId: string, d: RecetteValidee) {
  return d.ingredients.map((i, ordre) => ({ recette_id: recetteId, nom: i.nom, quantite: i.quantite, unite: i.unite, optionnel: i.optionnel, ordre }));
}

/** Suffixe aléatoire court pour rendre un slug unique (« curry-coco-4f2a »). */
function suffixeAleatoire(): string {
  return crypto.randomUUID().slice(0, 4);
}

/** Vérifie que la photo vient du dossier du membre (ou qu'elle est inchangée), pour ne jamais afficher d'image d'un autre site. */
function photoAutorisee(imageUrl: string | null, userId: string, ancienne: string | null = null): boolean {
  return imageUrl === null || imageUrl === ancienne || cheminPhotoDuMembre(imageUrl, userId) !== null;
}

/** Ajoute ou retire le « j'aime » du membre sur une recette (le compteur public est tenu par la base). */
export async function basculerLike(recetteId: string): Promise<ResultatAction> {
  return basculerReaction("likes", recetteId);
}

/** Ajoute ou retire une recette des favoris du membre. */
export async function basculerFavori(recetteId: string): Promise<ResultatAction> {
  return basculerReaction("favoris", recetteId);
}

/** Bascule une ligne (membre, recette) dans la table likes ou favoris. */
async function basculerReaction(table: "likes" | "favoris", recetteId: string): Promise<ResultatAction> {
  const id = SchemaId.safeParse(recetteId);
  if (!id.success) return { ok: false, erreur: "Recette inconnue." };
  const { supabase, userId } = await membreConnecte();
  if (!userId) return { ok: false, erreur: "Connecte-toi pour garder tes recettes préférées." };

  const { data: existant } = await supabase.from(table).select("recette_id").eq("recette_id", id.data).maybeSingle();
  const { error } = existant
    ? await supabase.from(table).delete().eq("recette_id", id.data)
    : await supabase.from(table).insert({ recette_id: id.data });
  if (error) return { ok: false, erreur: "L'action n'a pas pu être enregistrée. Réessaie." };

  revalidatePath("/recettes/[slug]", "page");
  if (table === "favoris") revalidatePath("/favoris");
  const actif = !existant;
  const message =
    table === "likes"
      ? actif ? "Merci pour ton « j'aime » !" : "« J'aime » retiré."
      : actif ? "Recette ajoutée à tes favoris." : "Recette retirée de tes favoris.";
  return { ok: true, message, actif };
}

/**
 * Ajoute les ingrédients d'une recette à la liste de courses, aux quantités du nombre de portions choisi.
 * seulementManquants : seulement ce qui n'est pas dans le stock (ni basique ni facultatif) ; sinon tous
 * les ingrédients non facultatifs. Un produit déjà sur la liste (même ingrédient, ou même nom et même unité)
 * voit sa quantité augmenter au lieu d'être dupliqué.
 */
export async function ajouterAuxCourses(recetteId: string, portions: number, seulementManquants: boolean): Promise<ResultatAction> {
  const lus = z.object({ id: SchemaId, portions: z.number().int().min(1).max(50), seulementManquants: z.boolean() }).safeParse({ id: recetteId, portions, seulementManquants });
  if (!lus.success) return { ok: false, erreur: "Demande invalide." };
  const { supabase, userId } = await membreConnecte();
  if (!userId) return { ok: false, erreur: "Connecte-toi pour garder ta liste de courses." };

  const [{ data: recette }, { data: lignes }] = await Promise.all([
    supabase.from("recettes").select("id, portions").eq("id", lus.data.id).maybeSingle<{ id: string; portions: number }>(),
    supabase.from("recette_ingredients").select(COLONNES_INGREDIENTS).eq("recette_id", lus.data.id).order("ordre"),
  ]);
  if (!recette) return { ok: false, erreur: "Cette recette n'existe plus." };
  const ingredients = ((lignes ?? []) as LigneIngredientBase[]).map(versIngredientFiche);

  let aAjouter: IngredientFiche[];
  if (lus.data.seulementManquants) {
    const { data: stock } = await supabase.from("stock").select("ingredient_id, nom");
    aAjouter = classer(ingredients, (stock ?? []) as ProduitDuStock[]).aAcheter;
  } else {
    aAjouter = ingredients.filter((i) => !i.optionnel);
  }
  if (aAjouter.length === 0) return { ok: true, message: "Tu as déjà tout ce qu'il faut : rien à ajouter à ta liste." };

  const facteur = lus.data.portions / recette.portions;
  /** Quantité à la bonne échelle, arrondie au centième. */
  const echelle = (q: number | null) => (q === null ? null : Math.round(q * facteur * 100) / 100);

  // Lignes encore à acheter (non cochées) : on fusionne avec elles plutôt que de créer des doublons.
  const { data: existantes } = await supabase.from("courses").select("id, ingredient_id, nom, quantite, unite").eq("coche", false);
  type Ligne = { id: number | null; ingredient_id: number | null; nom: string; quantite: number | null; unite: string; modifiee: boolean };
  const liste: Ligne[] = ((existantes ?? []) as Omit<Ligne, "modifiee">[]).map((l) => ({ ...l, quantite: l.quantite === null ? null : Number(l.quantite), modifiee: false }));

  for (const i of aAjouter) {
    const quantite = echelle(i.quantite);
    const meme = liste.find(
      (l) => (i.ingredient_id !== null && l.ingredient_id === i.ingredient_id && comparable(l.unite) === comparable(i.unite))
        || (comparable(l.nom) === comparable(i.nom) && comparable(l.unite) === comparable(i.unite)),
    );
    if (meme) {
      // Deux quantités connues s'additionnent ; une quantité inconnue (« du sel ») garde l'autre.
      meme.quantite = meme.quantite !== null && quantite !== null ? Math.round((meme.quantite + quantite) * 100) / 100 : (meme.quantite ?? quantite);
      meme.modifiee = true;
    } else {
      liste.push({ id: null, ingredient_id: i.ingredient_id, nom: i.nom, quantite, unite: i.unite, modifiee: true });
    }
  }

  const nouvelles = liste.filter((l) => l.id === null);
  const majs = liste.filter((l): l is Ligne & { id: number } => l.id !== null && l.modifiee);
  const resultats = await Promise.all([
    nouvelles.length
      ? supabase.from("courses").insert(nouvelles.map((l) => ({ ingredient_id: l.ingredient_id, nom: l.nom, quantite: l.quantite, unite: l.unite, recette_id: recette.id })))
      : Promise.resolve({ error: null }),
    ...majs.map((l) => supabase.from("courses").update({ quantite: l.quantite }).eq("id", l.id)),
  ]);
  if (resultats.some((r) => r.error)) return { ok: false, erreur: "Ta liste de courses n'a pas pu être mise à jour. Réessaie." };

  revalidatePath("/courses");
  revalidatePath("/");
  const n = aAjouter.length;
  return { ok: true, message: `${n} produit${n > 1 ? "s" : ""} ajouté${n > 1 ? "s" : ""} à ta liste de courses.` };
}

/** Crée une recette du membre (et ses ingrédients) ; renvoie son slug pour afficher la fiche. */
export async function creerRecette(donnees: DonneesRecette): Promise<ResultatAction> {
  const lus = SchemaRecette.safeParse(donnees);
  if (!lus.success) return { ok: false, erreur: "Certains champs sont à corriger.", champs: erreursParChamp(lus.error) };
  const { supabase, userId } = await membreConnecte();
  if (!userId) return { ok: false, erreur: "Connecte-toi pour publier une recette." };
  if (!photoAutorisee(lus.data.image_url, userId)) return { ok: false, erreur: "Photo refusée : renvoie-la depuis le formulaire.", champs: { image_url: "Photo refusée." } };

  // Slug lisible ; s'il est pris (même par une recette privée invisible pour nous), on ajoute un suffixe.
  const base = versSlug(lus.data.titre);
  const { data: pris } = await supabase.from("recettes").select("id").eq("slug", base).maybeSingle();
  let slug = pris ? `${base.slice(0, 74)}-${suffixeAleatoire()}` : base;
  let recetteId: string | null = null;
  for (let essai = 0; essai < 4 && !recetteId; essai++) {
    const { data, error } = await supabase
      .from("recettes")
      .insert({ ...colonnesRecette(lus.data), slug, auteur_id: userId, source: "membre" })
      .select("id")
      .single<{ id: string }>();
    if (data) recetteId = data.id;
    else if (error?.code === "23505") slug = `${base.slice(0, 74)}-${suffixeAleatoire()}`; // slug déjà utilisé
    else return { ok: false, erreur: "La recette n'a pas pu être enregistrée. Réessaie." };
  }
  if (!recetteId) return { ok: false, erreur: "La recette n'a pas pu être enregistrée. Réessaie." };

  const { error } = await supabase.from("recette_ingredients").insert(lignesIngredients(recetteId, lus.data));
  if (error) {
    // Pas de recette sans ingrédients : on annule la création.
    await supabase.from("recettes").delete().eq("id", recetteId);
    return { ok: false, erreur: "Les ingrédients n'ont pas pu être enregistrés. Réessaie." };
  }

  revalidatePath("/recettes");
  revalidatePath("/mes-recettes");
  return { ok: true, message: lus.data.publiee ? "Ta recette est publiée !" : "Ta recette est enregistrée (privée).", slug };
}

/** Modifie une recette du membre et remplace tous ses ingrédients (l'adresse de la page ne change pas). */
export async function modifierRecette(id: string, donnees: DonneesRecette): Promise<ResultatAction> {
  const idLu = SchemaId.safeParse(id);
  if (!idLu.success) return { ok: false, erreur: "Recette inconnue." };
  const lus = SchemaRecette.safeParse(donnees);
  if (!lus.success) return { ok: false, erreur: "Certains champs sont à corriger.", champs: erreursParChamp(lus.error) };
  const { supabase, userId } = await membreConnecte();
  if (!userId) return { ok: false, erreur: "Connecte-toi pour modifier ta recette." };

  const { data: avant } = await supabase
    .from("recettes")
    .select("id, slug, image_url, auteur_id, source")
    .eq("id", idLu.data)
    .maybeSingle<{ id: string; slug: string; image_url: string | null; auteur_id: string | null; source: string }>();
  if (!avant || avant.auteur_id !== userId || avant.source === "recettio") return { ok: false, erreur: "Tu ne peux modifier que tes propres recettes." };
  if (!photoAutorisee(lus.data.image_url, userId, avant.image_url)) return { ok: false, erreur: "Photo refusée : renvoie-la depuis le formulaire.", champs: { image_url: "Photo refusée." } };

  const { data: maj, error } = await supabase.from("recettes").update(colonnesRecette(lus.data)).eq("id", avant.id).select("id").maybeSingle();
  if (error || !maj) return { ok: false, erreur: "La recette n'a pas pu être modifiée. Réessaie." };

  // Ingrédients : on remplace la liste entière (plus simple et sûr que de comparer ligne à ligne).
  const suppression = await supabase.from("recette_ingredients").delete().eq("recette_id", avant.id);
  const ajout = suppression.error ? suppression : await supabase.from("recette_ingredients").insert(lignesIngredients(avant.id, lus.data));
  if (ajout.error) return { ok: false, erreur: "Les ingrédients n'ont pas pu être enregistrés. Réessaie." };

  // Ancienne photo remplacée ou retirée : on la supprime du stockage si elle était dans le dossier du membre.
  if (avant.image_url && avant.image_url !== lus.data.image_url) {
    const chemin = cheminPhotoDuMembre(avant.image_url, userId);
    if (chemin) await supabase.storage.from("recettes").remove([chemin]);
  }

  revalidatePath("/recettes");
  revalidatePath(`/recettes/${avant.slug}`);
  revalidatePath("/mes-recettes");
  revalidatePath("/favoris");
  return { ok: true, message: "Ta recette est modifiée.", slug: avant.slug };
}

/** Supprime une recette du membre, et sa photo si elle est dans son dossier du stockage. */
export async function supprimerRecette(id: string): Promise<ResultatAction> {
  const idLu = SchemaId.safeParse(id);
  if (!idLu.success) return { ok: false, erreur: "Recette inconnue." };
  const { supabase, userId } = await membreConnecte();
  if (!userId) return { ok: false, erreur: "Connecte-toi pour supprimer ta recette." };

  const { data: recette } = await supabase
    .from("recettes")
    .select("id, slug, image_url, auteur_id")
    .eq("id", idLu.data)
    .maybeSingle<{ id: string; slug: string; image_url: string | null; auteur_id: string | null }>();
  if (!recette || recette.auteur_id !== userId) return { ok: false, erreur: "Tu ne peux supprimer que tes propres recettes." };

  const { data: supprimee, error } = await supabase.from("recettes").delete().eq("id", recette.id).select("id").maybeSingle();
  if (error || !supprimee) return { ok: false, erreur: "La recette n'a pas pu être supprimée. Réessaie." };

  const chemin = cheminPhotoDuMembre(recette.image_url, userId);
  if (chemin) await supabase.storage.from("recettes").remove([chemin]);

  revalidatePath("/recettes");
  revalidatePath(`/recettes/${recette.slug}`);
  revalidatePath("/mes-recettes");
  revalidatePath("/favoris");
  return { ok: true, message: "Ta recette est supprimée." };
}

/** Publie (visible par tous) ou dépublie (privée) une recette du membre. */
export async function publierRecette(id: string, publiee: boolean): Promise<ResultatAction> {
  const lus = z.object({ id: SchemaId, publiee: z.boolean() }).safeParse({ id, publiee });
  if (!lus.success) return { ok: false, erreur: "Demande invalide." };
  const { supabase, userId } = await membreConnecte();
  if (!userId) return { ok: false, erreur: "Connecte-toi pour publier ta recette." };

  // La règle RLS limite la modification à l'auteur : aucune ligne renvoyée = pas le droit.
  const { data, error } = await supabase
    .from("recettes")
    .update({ publiee: lus.data.publiee })
    .eq("id", lus.data.id)
    .eq("auteur_id", userId)
    .select("slug")
    .maybeSingle<{ slug: string }>();
  if (error || !data) return { ok: false, erreur: "Tu ne peux publier que tes propres recettes." };

  revalidatePath("/recettes");
  revalidatePath(`/recettes/${data.slug}`);
  revalidatePath("/mes-recettes");
  return { ok: true, message: lus.data.publiee ? "Ta recette est publiée : tout le monde peut la voir." : "Ta recette est redevenue privée.", actif: lus.data.publiee, slug: data.slug };
}
