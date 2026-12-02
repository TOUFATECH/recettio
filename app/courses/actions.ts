"use server";

// Actions serveur de la liste de courses : cocher, ajouter, supprimer, retirer les produits cochés,
// et ranger les produits cochés dans le stock (achetés → garde-manger).
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { clientServeur } from "@/lib/supabase/serveur";
import { ajouterAuStock, type ResultatAction } from "@/app/stock/actions";

/** Produit saisi à la main dans la liste. */
const SchemaProduitCourses = z.object({
  nom: z.string().trim().min(1, "Écris le nom du produit.").max(80, "Nom trop long (80 caractères au plus)."),
  quantite: z.number().positive("La quantité doit être un nombre positif.").max(100000).nullable(),
  unite: z.string().trim().max(20, "Unité trop longue."),
});

/** Produit reçu par ajouterCourse. */
export type ProduitCourses = z.infer<typeof SchemaProduitCourses>;

const SchemaId = z.number().int().positive();

/** Client Supabase et identifiant du membre, ou null si la session a expiré. */
async function membreConnecte() {
  const supabase = await clientServeur();
  const { data } = await supabase.auth.getUser();
  return data.user ? { supabase, id: data.user.id } : null;
}

/** Revalide les pages qui affichent la liste (page Courses, aperçu « Ta liste » de l'accueil). */
function rafraichir() {
  revalidatePath("/courses");
  revalidatePath("/");
}

/** Coche ou décoche un produit (« dans le panier »). */
export async function cocherCourse(id: number, coche: boolean): Promise<ResultatAction> {
  const lu = z.object({ id: SchemaId, coche: z.boolean() }).safeParse({ id, coche });
  if (!lu.success) return { ok: false, erreur: "Produit introuvable." };
  const m = await membreConnecte();
  if (!m) return { ok: false, erreur: "Connecte-toi pour modifier ta liste." };
  const { error } = await m.supabase.from("courses").update({ coche: lu.data.coche }).eq("id", lu.data.id);
  if (error) return { ok: false, erreur: "Le produit n'a pas pu être coché. Réessaie." };
  rafraichir();
  return { ok: true, message: lu.data.coche ? "Produit mis dans le panier." : "Produit remis dans la liste." };
}

/** Ajoute un produit saisi à la main. */
export async function ajouterCourse(produit: ProduitCourses): Promise<ResultatAction> {
  const lu = SchemaProduitCourses.safeParse(produit);
  if (!lu.success) return { ok: false, erreur: lu.error.issues[0]?.message ?? "Produit invalide." };
  const m = await membreConnecte();
  if (!m) return { ok: false, erreur: "Connecte-toi pour modifier ta liste." };
  const { error } = await m.supabase.from("courses").insert({ nom: lu.data.nom, quantite: lu.data.quantite, unite: lu.data.unite });
  if (error) return { ok: false, erreur: "Le produit n'a pas pu être ajouté. Réessaie." };
  rafraichir();
  return { ok: true, message: `${lu.data.nom} ajouté à ta liste.` };
}

/** Supprime un produit de la liste. */
export async function supprimerCourse(id: number): Promise<ResultatAction> {
  const lu = SchemaId.safeParse(id);
  if (!lu.success) return { ok: false, erreur: "Produit introuvable." };
  const m = await membreConnecte();
  if (!m) return { ok: false, erreur: "Connecte-toi pour modifier ta liste." };
  const { error } = await m.supabase.from("courses").delete().eq("id", lu.data);
  if (error) return { ok: false, erreur: "Le produit n'a pas pu être retiré. Réessaie." };
  rafraichir();
  return { ok: true, message: "Produit retiré de la liste." };
}

/** Retire de la liste tous les produits cochés. */
export async function retirerCoches(): Promise<ResultatAction> {
  const m = await membreConnecte();
  if (!m) return { ok: false, erreur: "Connecte-toi pour modifier ta liste." };
  const { error } = await m.supabase.from("courses").delete().eq("coche", true);
  if (error) return { ok: false, erreur: "Les produits cochés n'ont pas pu être retirés. Réessaie." };
  rafraichir();
  return { ok: true, message: "Produits cochés retirés de la liste." };
}

/** Range les produits cochés dans le stock (sans doublon), puis les retire de la liste. */
export async function rangerCochesDansStock(): Promise<ResultatAction> {
  const m = await membreConnecte();
  if (!m) return { ok: false, erreur: "Connecte-toi pour modifier ta liste." };
  const { data, error } = await m.supabase.from("courses").select("id, nom, quantite, unite").eq("coche", true).limit(200);
  if (error) return { ok: false, erreur: "La liste n'a pas pu être lue. Réessaie." };
  const coches = (data ?? []) as { id: number; nom: string; quantite: number | null; unite: string }[];
  if (coches.length === 0) return { ok: false, erreur: "Aucun produit coché à ranger." };

  // ajouterAuStock accepte 50 produits à la fois : envoi par paquets.
  for (let i = 0; i < coches.length; i += 50) {
    const paquet = coches.slice(i, i + 50).map((c) => ({ nom: c.nom, quantite: c.quantite === null ? null : Number(c.quantite), unite: c.unite }));
    const r = await ajouterAuStock(paquet);
    if (!r.ok) return r;
  }
  const { error: erreurSuppression } = await m.supabase.from("courses").delete().in("id", coches.map((c) => c.id));
  if (erreurSuppression) return { ok: false, erreur: "Produits rangés dans le stock, mais pas retirés de la liste. Retire-les à la main." };
  rafraichir();
  revalidatePath("/stock");
  const n = coches.length;
  return { ok: true, message: `${n} produit${n > 1 ? "s" : ""} rangé${n > 1 ? "s" : ""} dans ton stock.` };
}
