/**
 * Mise en forme des données pour l'affichage : quantités, durées, libellés des régimes et catégories.
 * Utilisable côté serveur et dans le navigateur.
 */
import type { Categorie, Difficulte, Regime, StatutCommande } from "@/types/base";

/** Libellés lisibles des régimes. */
export const LIBELLES_REGIMES: Record<Regime, string> = {
  vegetarien: "Végétarien",
  vegan: "Vegan",
  "sans-gluten": "Sans gluten",
  "sans-lactose": "Sans lactose",
  "sans-oeuf": "Sans œufs",
  "sans-porc": "Sans porc",
};

/** Libellés des catégories de recettes. */
export const LIBELLES_CATEGORIES: Record<Categorie, string> = {
  entree: "Entrée",
  plat: "Plat",
  dessert: "Dessert",
  "petit-dejeuner": "Petit-déjeuner",
  accompagnement: "Accompagnement",
  boisson: "Boisson",
};

/** Libellés de la difficulté. */
export const LIBELLES_DIFFICULTE: Record<Difficulte, string> = { facile: "Facile", moyen: "Moyen", difficile: "Difficile" };

/** Libellés des statuts de commande. */
export const LIBELLES_STATUTS: Record<StatutCommande, string> = {
  envoyee: "Envoyée",
  acceptee: "Acceptée par le magasin",
  prete: "Prête",
  livree: "Livrée / retirée",
  annulee: "Annulée",
};

/** Libellés des allergènes réglementaires (codes de la colonne ingredients.allergenes). */
export const LIBELLES_ALLERGENES: Record<string, string> = {
  gluten: "Gluten", lait: "Lait", oeuf: "Œufs", poisson: "Poisson", crustaces: "Crustacés", arachide: "Arachide",
  soja: "Soja", "fruits-a-coque": "Fruits à coque", celeri: "Céleri", moutarde: "Moutarde", sesame: "Sésame",
  sulfites: "Sulfites", lupin: "Lupin", mollusques: "Mollusques",
};

/** Liste des régimes proposés dans les filtres. */
export const REGIMES: Regime[] = ["vegetarien", "vegan", "sans-gluten", "sans-lactose", "sans-oeuf", "sans-porc"];

/** Vrai si la valeur est un régime connu (validation des paramètres d'adresse). */
export function estRegime(valeur: string): valeur is Regime {
  return (REGIMES as string[]).includes(valeur);
}

/** « 90 » → « 1 h 30 », « 25 » → « 25 min ». */
export function formaterDuree(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m ? `${h} h ${m}` : `${h} h`;
}

/** Durée d'un minuteur en secondes → « 2:05 ». */
export function formaterMinuteur(secondes: number): string {
  const s = Math.max(0, Math.round(secondes));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/**
 * Quantité adaptée au nombre de portions : (2, "gousses", 1.5) → « 3 gousses ».
 * Arrondi lisible : entier au-dessus de 10, une décimale (virgule française) en dessous.
 */
export function formaterQuantite(quantite: number | null, unite: string, facteur = 1): string {
  if (quantite === null) return unite;
  const valeur = quantite * facteur;
  const arrondi = valeur >= 10 ? Math.round(valeur) : Math.round(valeur * 10) / 10;
  const texte = String(arrondi).replace(".", ",");
  return unite ? `${texte} ${unite}` : texte;
}

/** Date lisible en français : « 2 déc. 2026 ». */
export function formaterDate(iso: string): string {
  return new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", year: "numeric", timeZone: "Indian/Mayotte" }).format(new Date(iso));
}

/** Texte → identifiant d'adresse : « Poisson coco & bananes » → « poisson-coco-bananes ». */
export function versSlug(texte: string): string {
  return (
    texte
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .replace(/œ/g, "oe")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 80) || "recette"
  );
}
