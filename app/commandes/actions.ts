"use server";

// Actions serveur des commandes de courses : envoi d'une commande (en-tête + lignes) et annulation
// tant que le magasin ne l'a pas acceptée (fonction SQL annuler_commande).
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { clientServeur } from "@/lib/supabase/serveur";
import { CRENEAUX, telephoneValide } from "@/components/compte/commandes";

/** État renvoyé aux formulaires (useActionState) : null au départ. */
export type EtatCommande = null | { ok: true; message: string } | { ok: false; erreur: string };

/** Une ligne de commande, modifiable par le membre avant l'envoi. */
const SchemaLigne = z.object({
  nom: z.string().trim().min(1, "Chaque produit doit avoir un nom.").max(80, "Nom de produit trop long."),
  quantite: z.number().positive("Les quantités doivent être positives.").max(100000).nullable(),
  unite: z.string().trim().max(20, "Unité trop longue."),
});

const SchemaCommande = z
  .object({
    lignes: z.array(SchemaLigne).min(1, "Ajoute au moins un produit à ta commande.").max(100, "100 produits au plus par commande."),
    mode: z.enum(["retrait", "livraison"], { error: "Choisis le retrait en magasin ou la livraison." }),
    magasin: z.string().trim().max(120, "Nom du magasin trop long."),
    adresse: z.string().trim().max(300, "Adresse trop longue."),
    creneau: z.enum(CRENEAUX, { error: "Choisis un créneau." }),
    telephone: z.string().trim().refine(telephoneValide, "Numéro de téléphone invalide (ex. 0639 12 34 56)."),
    note: z.string().trim().max(500, "Note trop longue (500 caractères au plus)."),
  })
  .refine((c) => c.mode === "retrait" || c.adresse.length >= 5, { message: "Indique l'adresse de livraison.", path: ["adresse"] });

/** Lit un champ texte (chaîne vide si absent). */
function texte(formData: FormData, nom: string): string {
  const v = formData.get(nom);
  return typeof v === "string" ? v : "";
}

/** Lit les lignes envoyées en JSON par le formulaire (tableau vide si illisible). */
function lireLignes(formData: FormData): unknown {
  try {
    return JSON.parse(texte(formData, "lignes")) as unknown;
  } catch {
    return [];
  }
}

/** Envoie la commande : en-tête puis lignes (RLS : le membre ne crée que les siennes), puis page de suivi. */
export async function passerCommande(_etat: EtatCommande, formData: FormData): Promise<EtatCommande> {
  const lus = SchemaCommande.safeParse({
    lignes: lireLignes(formData),
    mode: texte(formData, "mode"),
    magasin: texte(formData, "magasin"),
    adresse: texte(formData, "adresse"),
    creneau: texte(formData, "creneau"),
    telephone: texte(formData, "telephone"),
    note: texte(formData, "note"),
  });
  if (!lus.success) return { ok: false, erreur: lus.error.issues[0]?.message ?? "Formulaire incomplet." };
  const c = lus.data;

  const supabase = await clientServeur();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { ok: false, erreur: "Ta session a expiré : reconnecte-toi pour commander." };

  const { data: commande, error } = await supabase
    .from("commandes")
    .insert({
      mode: c.mode,
      magasin: c.magasin,
      adresse: c.mode === "livraison" ? c.adresse : "",
      creneau: c.creneau,
      telephone: c.telephone.replace(/\s+/g, " "),
      note: c.note,
    })
    .select("id")
    .single<{ id: string }>();
  if (error || !commande) return { ok: false, erreur: "Ta commande n'a pas pu être enregistrée. Réessaie dans un instant." };

  const { error: erreurLignes } = await supabase
    .from("commande_lignes")
    .insert(c.lignes.map((l) => ({ commande_id: commande.id, nom: l.nom, quantite: l.quantite, unite: l.unite })));
  if (erreurLignes) {
    // Commande sans produits : on l'annule pour ne pas laisser une commande vide chez le magasin.
    await supabase.rpc("annuler_commande", { p_commande: commande.id });
    return { ok: false, erreur: "Les produits de ta commande n'ont pas pu être enregistrés. Réessaie." };
  }

  revalidatePath("/commandes");
  redirect(`/commandes/${commande.id}`);
}

/** Annule une commande encore au statut « envoyée » (vérifié par la fonction SQL). */
export async function annulerCommande(_etat: EtatCommande, formData: FormData): Promise<EtatCommande> {
  const id = z.uuid().safeParse(formData.get("id"));
  if (!id.success) return { ok: false, erreur: "Commande introuvable." };
  const supabase = await clientServeur();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { ok: false, erreur: "Ta session a expiré : reconnecte-toi." };

  const { data, error } = await supabase.rpc("annuler_commande", { p_commande: id.data });
  if (error) return { ok: false, erreur: "L'annulation n'a pas abouti. Réessaie." };
  if (data !== true) return { ok: false, erreur: "Cette commande ne peut plus être annulée : le magasin l'a déjà prise en charge. Appelle-le si besoin." };

  revalidatePath("/commandes");
  revalidatePath(`/commandes/${id.data}`);
  return { ok: true, message: "Ta commande est annulée." };
}
