/**
 * Outils partagés (serveur et navigateur) pour les ingrédients d'une recette :
 * comparaison de noms sans accents et classement « à acheter / déjà chez toi / basiques et facultatifs ».
 */

/** Ingrédient d'une recette tel qu'affiché sur la fiche (basique = sel, huile, eau… supposés présents). */
export type IngredientFiche = {
  id: number;
  ingredient_id: number | null;
  nom: string;
  quantite: number | null;
  unite: string;
  optionnel: boolean;
  basique: boolean;
};

/** Colonnes à lire dans recette_ingredients (avec l'indication « basique » du catalogue). */
export const COLONNES_INGREDIENTS = "id, ingredient_id, nom, quantite, unite, optionnel, ingredients(basique)";

/** Ligne de recette_ingredients telle que renvoyée par la base avec COLONNES_INGREDIENTS. */
export type LigneIngredientBase = {
  id: number;
  ingredient_id: number | null;
  nom: string;
  quantite: number | string | null;
  unite: string;
  optionnel: boolean;
  // Relation « plusieurs vers un » : un objet à l'exécution, un tableau pour les types sans schéma généré.
  ingredients: { basique: boolean } | { basique: boolean }[] | null;
};

/** Convertit une ligne de la base en ingrédient de fiche (quantité numérique, « basique » à plat). */
export function versIngredientFiche(l: LigneIngredientBase): IngredientFiche {
  const catalogue = Array.isArray(l.ingredients) ? l.ingredients[0] : l.ingredients;
  return {
    id: l.id,
    ingredient_id: l.ingredient_id,
    nom: l.nom,
    quantite: l.quantite === null ? null : Number(l.quantite),
    unite: l.unite,
    optionnel: l.optionnel,
    basique: catalogue?.basique ?? false,
  };
}

/** Produit du garde-manger du membre, réduit à ce qui sert à la comparaison. */
export type ProduitDuStock = { ingredient_id: number | null; nom: string };

/** Ingrédients d'une recette répartis selon le stock du membre. */
export type Classement = {
  aAcheter: IngredientFiche[];
  dejaLa: IngredientFiche[];
  autres: IngredientFiche[];
};

/** Texte comparable : minuscules, sans accents ni espaces superflus (« Œufs » = « oeufs »). */
export function comparable(texte: string): string {
  return texte
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/œ/g, "oe")
    .replace(/\s+/g, " ")
    .trim();
}

/** Même nom au pluriel simple près (« tomate » / « tomates »), comme la fonction SQL resoudre_un_ingredient. */
function memeNom(a: string, b: string): boolean {
  const x = comparable(a);
  const y = comparable(b);
  return x === y || `${x}s` === y || x === `${y}s`;
}

/** Vrai si l'ingrédient est dans le stock : même ingrédient du catalogue, ou même nom. */
export function estEnStock(ingredient: Pick<IngredientFiche, "ingredient_id" | "nom">, stock: ProduitDuStock[]): boolean {
  return stock.some(
    (p) => (ingredient.ingredient_id !== null && p.ingredient_id === ingredient.ingredient_id) || memeNom(p.nom, ingredient.nom),
  );
}

/**
 * Répartit les ingrédients : à acheter (ni en stock, ni basique, ni facultatif),
 * déjà chez toi (en stock), et le reste (basiques du placard et facultatifs absents du stock).
 */
export function classer(ingredients: IngredientFiche[], stock: ProduitDuStock[]): Classement {
  const resultat: Classement = { aAcheter: [], dejaLa: [], autres: [] };
  for (const i of ingredients) {
    if (estEnStock(i, stock)) resultat.dejaLa.push(i);
    else if (i.optionnel || i.basique) resultat.autres.push(i);
    else resultat.aAcheter.push(i);
  }
  return resultat;
}
