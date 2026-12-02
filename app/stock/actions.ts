"use server";

// Actions serveur du garde-manger (stock) : ajout de produits, utilisé aussi par la page « Cuisiner »
// (produits reconnus sur une photo → « Ajouter à mon stock »).
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { clientServeur } from "@/lib/supabase/serveur";
import { aujourdhuiMayotte } from "@/components/compte/peremption";

/** Un produit à ranger dans le stock. */
const SchemaProduit = z.object({
  nom: z.string().trim().min(1).max(80),
  quantite: z.number().positive().max(100000).nullable().optional(),
  unite: z.string().trim().max(20).optional(),
  peremption: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
});

/** Produit reçu par ajouterAuStock (validé par SchemaProduit). */
export type ProduitStock = z.infer<typeof SchemaProduit>;

/** Résultat d'une action : succès avec un message, ou erreur lisible. */
export type ResultatAction = { ok: true; message: string } | { ok: false; erreur: string };

/**
 * Ajoute des produits au stock du membre connecté (au plus 50 à la fois).
 * Les produits déjà présents (même nom, sans accents ni majuscules) ne sont pas dupliqués.
 */
export async function ajouterAuStock(produits: ProduitStock[]): Promise<ResultatAction> {
  const lus = z.array(SchemaProduit).min(1).max(50).safeParse(produits);
  if (!lus.success) return { ok: false, erreur: "Liste de produits invalide." };
  const supabase = await clientServeur();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { ok: false, erreur: "Connecte-toi pour enregistrer ton stock." };

  // Noms déjà en stock, comparés sans accents ni majuscules, pour éviter les doublons.
  const comparable = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
  const { data: existants } = await supabase.from("stock").select("nom");
  const deja = new Set((existants ?? []).map((e: { nom: string }) => comparable(e.nom)));
  const nouveaux = lus.data.filter((p) => !deja.has(comparable(p.nom)));
  if (nouveaux.length === 0) return { ok: true, message: "Ces produits sont déjà dans ton stock." };

  const { error } = await supabase.from("stock").insert(
    nouveaux.map((p) => ({ nom: p.nom, quantite: p.quantite ?? null, unite: p.unite ?? "", peremption: p.peremption ?? null })),
  );
  if (error) return { ok: false, erreur: "Le stock n'a pas pu être enregistré. Réessaie." };
  revalidatePath("/stock");
  return { ok: true, message: `${nouveaux.length} produit${nouveaux.length > 1 ? "s" : ""} ajouté${nouveaux.length > 1 ? "s" : ""} à ton stock.` };
}

// --------------------------------------------------------------------------
// Gestion de la page « Mon stock » : ajout depuis le formulaire, quantité, suppression, produits périmés.
// --------------------------------------------------------------------------

/** Lit un nombre saisi en français (« 1,5 ») ; vide → null ; texte invalide → NaN. */
function lireNombre(valeur: FormDataEntryValue | null): number | null {
  if (typeof valeur !== "string" || valeur.trim() === "") return null;
  return Number(valeur.trim().replace(",", "."));
}

/** État du formulaire d'ajout (useActionState) : null au départ. */
export type EtatAjoutStock = null | ResultatAction;

/** Ajout d'un produit depuis le formulaire de /stock (nom, quantité, unité, péremption facultative). */
export async function ajouterProduitStock(_etat: EtatAjoutStock, formData: FormData): Promise<EtatAjoutStock> {
  const quantite = lireNombre(formData.get("quantite"));
  const peremption = formData.get("peremption");
  const lu = SchemaProduit.safeParse({
    nom: formData.get("nom"),
    quantite,
    unite: formData.get("unite") ?? "",
    peremption: typeof peremption === "string" && peremption !== "" ? peremption : null,
  });
  if (!lu.success) {
    if (quantite !== null && !(quantite > 0)) return { ok: false, erreur: "La quantité doit être un nombre positif (ex. 2 ou 1,5)." };
    return { ok: false, erreur: "Écris le nom du produit (80 caractères au plus)." };
  }
  return ajouterAuStock([lu.data]);
}

/** Modifie la quantité d'un produit du stock (null = quantité non précisée). */
export async function modifierQuantiteStock(id: number, quantite: number | null): Promise<ResultatAction> {
  const lu = z.object({ id: z.number().int().positive(), quantite: z.number().positive().max(100000).nullable() }).safeParse({ id, quantite });
  if (!lu.success) return { ok: false, erreur: "La quantité doit être un nombre positif." };
  const supabase = await clientServeur();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { ok: false, erreur: "Connecte-toi pour modifier ton stock." };
  const { error } = await supabase.from("stock").update({ quantite: lu.data.quantite }).eq("id", lu.data.id);
  if (error) return { ok: false, erreur: "La quantité n'a pas pu être enregistrée. Réessaie." };
  revalidatePath("/stock");
  return { ok: true, message: "Quantité mise à jour." };
}

/** Retire un produit du stock (la RLS limite la suppression aux produits du membre). */
export async function supprimerDuStock(id: number): Promise<ResultatAction> {
  const lu = z.number().int().positive().safeParse(id);
  if (!lu.success) return { ok: false, erreur: "Produit introuvable." };
  const supabase = await clientServeur();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { ok: false, erreur: "Connecte-toi pour modifier ton stock." };
  const { error } = await supabase.from("stock").delete().eq("id", lu.data);
  if (error) return { ok: false, erreur: "Le produit n'a pas pu être retiré. Réessaie." };
  revalidatePath("/stock");
  return { ok: true, message: "Produit retiré du stock." };
}

/** Retire d'un coup tous les produits dont la date de péremption est dépassée. */
export async function viderPerimes(): Promise<ResultatAction> {
  const supabase = await clientServeur();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { ok: false, erreur: "Connecte-toi pour modifier ton stock." };
  const { error, count } = await supabase.from("stock").delete({ count: "exact" }).lt("peremption", aujourdhuiMayotte());
  if (error) return { ok: false, erreur: "Les produits périmés n'ont pas pu être retirés. Réessaie." };
  revalidatePath("/stock");
  const n = count ?? 0;
  return { ok: true, message: n > 0 ? `${n} produit${n > 1 ? "s" : ""} périmé${n > 1 ? "s" : ""} retiré${n > 1 ? "s" : ""}.` : "Aucun produit périmé." };
}
