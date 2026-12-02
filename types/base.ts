/**
 * Types des données de la base Recettio (tables et fonctions du schéma supabase/migrations/0001_schema.sql).
 * Écrits à la main pour rester lisibles ; à tenir à jour si le schéma change.
 */

/** Régimes calculés automatiquement à partir des ingrédients d'une recette. */
export type Regime = "vegetarien" | "vegan" | "sans-gluten" | "sans-lactose" | "sans-oeuf" | "sans-porc";

/** Catégories de recettes (colonne recettes.categorie). */
export type Categorie = "entree" | "plat" | "dessert" | "petit-dejeuner" | "accompagnement" | "boisson";

/** Niveaux de difficulté (colonne recettes.difficulte). */
export type Difficulte = "facile" | "moyen" | "difficile";

/** Une étape de recette ; minuteur_s propose un minuteur en mode pas-à-pas. */
export type Etape = { texte: string; minuteur_s?: number };

/** Ligne de la table recettes. */
export type Recette = {
  id: string;
  slug: string;
  titre: string;
  description: string;
  image_url: string | null;
  origine: string;
  categorie: Categorie;
  temps_min: number;
  difficulte: Difficulte;
  portions: number;
  regimes: Regime[];
  allergenes: string[];
  etapes: Etape[];
  a_preparer: string[];
  auteur_id: string | null;
  auteur_pseudo: string | null;
  source: "recettio" | "membre" | "ia";
  publiee: boolean;
  likes_count: number;
  favoris_count: number;
  cree_le: string;
  modifie_le: string;
};

/** Ligne de la table recette_ingredients. */
export type RecetteIngredient = {
  id: number;
  recette_id: string;
  ingredient_id: number | null;
  nom: string;
  quantite: number | null;
  unite: string;
  optionnel: boolean;
  ordre: number;
};

/** Ligne de la table ingredients (catalogue de référence). */
export type Ingredient = {
  id: number;
  slug: string;
  nom: string;
  categorie: string;
  allergenes: string[];
  synonymes: string[];
  basique: boolean;
};

/** Résultat de la fonction recettes_possibles() : une recette et ce qu'il manque pour la faire. */
export type RecettePossible = Pick<
  Recette,
  "id" | "slug" | "titre" | "description" | "image_url" | "origine" | "categorie" | "temps_min" | "difficulte" | "regimes" | "likes_count"
> & { total: number; presents: number; manquants: string[]; score: number };

/** Résultat de la fonction resoudre_ingredients() : un nom saisi et l'ingrédient du catalogue trouvé. */
export type IngredientResolu = { saisi: string; ingredient_id: number | null; slug: string | null; nom: string | null; exact: boolean | null };

/** Ligne de la table profils (lisible par son seul titulaire). */
export type Profil = { id: string; pseudo: string; regimes: Regime[]; allergies: string[]; langue: "fr" | "en" | "shi"; cree_le: string };

/** Ligne de la table stock (garde-manger). */
export type LigneStock = { id: number; user_id: string; ingredient_id: number | null; nom: string; quantite: number | null; unite: string; peremption: string | null; ajoute_le: string };

/** Ligne de la table courses (liste de courses). */
export type LigneCourses = { id: number; user_id: string; ingredient_id: number | null; nom: string; quantite: number | null; unite: string; recette_id: string | null; coche: boolean; ajoute_le: string };

/** Statuts d'une commande, dans l'ordre normal de traitement. */
export type StatutCommande = "envoyee" | "acceptee" | "prete" | "livree" | "annulee";

/** Ligne de la table commandes. */
export type Commande = {
  id: string; numero: number; user_id: string; statut: StatutCommande; mode: "retrait" | "livraison";
  magasin: string; adresse: string; creneau: string; telephone: string; note: string; cree_le: string;
};

/** Ligne de la table commande_lignes. */
export type LigneCommande = { id: number; commande_id: string; nom: string; quantite: number | null; unite: string };
