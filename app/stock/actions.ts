"use server";

// Actions serveur du garde-manger (stock) : ajout de produits, utilisé aussi par la page « Cuisiner »
// (produits reconnus sur une photo → « Ajouter à mon stock »).
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { clientServeur } from "@/lib/supabase/serveur";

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
