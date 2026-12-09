/**
 * Accès à l'intelligence artificielle (Claude, via le SDK `ai` et `@ai-sdk/anthropic`) — serveur uniquement.
 * Trois usages : reconnaître les produits sur des photos, comprendre une envie écrite, inventer une recette.
 * Chaque réponse du modèle est revalidée par Zod : rien de ce que renvoie l'IA n'est utilisé sans contrôle.
 */
import "server-only";
import { APICallError, generateText, NoObjectGeneratedError, Output, RetryError, type FilePart, type TextPart } from "ai";
import { createAnthropic } from "@ai-sdk/anthropic";
import { z } from "zod";
import { REGIMES, versSlug } from "@/lib/format";
import type { Categorie, Difficulte, Regime } from "@/types/base";

/** Délai maximal d'un appel à l'IA (relances comprises), en millisecondes. */
const DELAI_MS = 60_000;

/** Catégories de recettes acceptées (mêmes valeurs que la colonne recettes.categorie). */
const CATEGORIES = ["entree", "plat", "dessert", "petit-dejeuner", "accompagnement", "boisson"] as const satisfies readonly Categorie[];

/** Niveaux de difficulté acceptés (colonne recettes.difficulte). */
const DIFFICULTES = ["facile", "moyen", "difficile"] as const satisfies readonly Difficulte[];

/** Régimes sous forme de tuple pour z.enum (même liste que lib/format.ts). */
const REGIMES_ENUM = REGIMES as [Regime, ...Regime[]];

/** Vrai si une clé d'API est configurée : sinon, le site propose la saisie manuelle à la place. */
export function iaDisponible(): boolean {
  return Boolean(process.env.ANTHROPIC_API_KEY?.trim());
}

/** Modèle de langage configuré (variable AI_MODELE, sinon le modèle par défaut ci-dessous). */
function modele() {
  const anthropic = createAnthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
  return anthropic(process.env.AI_MODELE ?? "claude-sonnet-5-5");
}

/**
 * Transforme une erreur du SDK en Error au message français lisible par le visiteur.
 * Les détails techniques (corps de réponse, clé…) ne sont jamais renvoyés.
 */
function traduireErreur(erreur: unknown): Error {
  // RetryError regroupe les tentatives : on examine la dernière.
  const cause = RetryError.isInstance(erreur) ? erreur.lastError : erreur;
  if (cause instanceof Error && (cause.name === "TimeoutError" || cause.name === "AbortError")) {
    return new Error("L'IA a mis trop de temps à répondre. Réessaie dans un instant.");
  }
  if (APICallError.isInstance(cause)) {
    const code = cause.statusCode ?? 0;
    if (code === 401 || code === 403) return new Error("Le service d'IA est mal configuré. Écris tes produits en attendant.");
    if (code === 429 || code === 529 || code >= 500) return new Error("L'IA est très demandée en ce moment. Réessaie dans une minute.");
    if (code === 400 || code === 413) return new Error("L'IA n'a pas pu lire cette demande (photo trop lourde ou illisible ?).");
  }
  if (NoObjectGeneratedError.isInstance(cause) || cause instanceof z.ZodError) {
    return new Error("L'IA a donné une réponse incomplète. Réessaie.");
  }
  return new Error("L'IA est indisponible pour le moment. Réessaie plus tard.");
}

/**
 * Appelle le modèle et renvoie un objet conforme au schéma demandé (generateText + Output.object).
 * Le schéma envoyé au modèle reste simple (sans bornes numériques, que l'API ne gère pas toujours) :
 * la validation stricte est faite ensuite par l'appelant.
 */
async function demanderObjet<T>(schema: z.ZodType<T>, consignes: string, contenu: Array<TextPart | FilePart>): Promise<T> {
  if (!iaDisponible()) throw new Error("L'IA n'est pas encore activée sur Recettio.");
  try {
    const { output } = await generateText({
      model: modele(),
      instructions: consignes,
      messages: [{ role: "user", content: contenu }],
      output: Output.object({ schema }),
      timeout: DELAI_MS,
      maxRetries: 1,
      temperature: 0.4,
    });
    return output;
  } catch (erreur) {
    throw traduireErreur(erreur);
  }
}

/** Nettoie un nom renvoyé par l'IA : espaces superflus, majuscule initiale, longueur bornée. */
function nettoyerNom(nom: string): string {
  const net = nom.replace(/\s+/g, " ").trim().slice(0, 80);
  return net.charAt(0).toLocaleUpperCase("fr-FR") + net.slice(1);
}

// ---------------------------------------------------------------------------
// 1. Reconnaissance des produits sur des photos
// ---------------------------------------------------------------------------

/** Schéma demandé au modèle pour les photos. */
const SchemaPhotosModele = z.object({
  produits: z.array(
    z.object({
      nom: z.string().describe("Nom français courant, au singulier, ex. « Tomate », « Banane verte », « Lait de coco »"),
      quantite: z.number().nullable().describe("Quantité visible, ou null si on ne peut pas la compter"),
      unite: z.string().describe("Unité de la quantité (« pièce », « g », « bouteille »…), ou chaîne vide"),
      confiance: z.number().describe("Certitude de la reconnaissance, de 0 à 1"),
    }),
  ),
});

/** Produit reconnu sur une photo, après contrôle. */
export type ProduitReconnu = { nom: string; quantite: number | null; unite: string; confiance: number };

/** Consignes données au modèle pour la reconnaissance des photos. */
const CONSIGNES_PHOTOS = `Tu es l'assistant de cuisine de Recettio (Mayotte et monde entier).
On te montre une ou plusieurs photos de produits alimentaires (frigo, placard, panier du marché).
Liste UNIQUEMENT les aliments réellement visibles. N'invente jamais un produit que tu ne vois pas.
Donne des noms français courants, au singulier, sans marque : « Tomate », « Oignon », « Banane verte », « Lait de coco », « Poulet », « Manioc ».
Regroupe les doublons (même produit sur plusieurs photos) en un seul élément.
Ignore les objets qui ne se mangent pas (boîtes vides, ustensiles, emballages non identifiables).
confiance : 1 si tu es certain, 0,5 si tu hésites, moins si c'est très incertain.
Au plus 40 produits.`;

/**
 * Reconnaît les aliments visibles sur 1 à 5 photos.
 * Les octets ne sont envoyés qu'au modèle : rien n'est enregistré.
 */
export async function analyserPhotos(images: { octets: Uint8Array; type: string }[]): Promise<{ produits: ProduitReconnu[] }> {
  if (images.length === 0) return { produits: [] };
  const contenu: Array<TextPart | FilePart> = [
    ...images.map((image): FilePart => ({ type: "file", mediaType: image.type, data: { type: "data", data: image.octets } })),
    { type: "text", text: "Quels aliments vois-tu sur ces photos ?" },
  ];
  const brut = await demanderObjet(SchemaPhotosModele, CONSIGNES_PHOTOS, contenu);

  // Contrôle et normalisation : noms non vides, confiance bornée entre 0 et 1, sans doublon.
  const vus = new Set<string>();
  const produits: ProduitReconnu[] = [];
  for (const p of brut.produits.slice(0, 40)) {
    const nom = nettoyerNom(p.nom);
    const cle = versSlug(nom);
    if (nom.length < 2 || vus.has(cle)) continue;
    vus.add(cle);
    produits.push({
      nom,
      quantite: p.quantite !== null && Number.isFinite(p.quantite) && p.quantite > 0 ? p.quantite : null,
      unite: p.unite.trim().slice(0, 20),
      confiance: Math.min(1, Math.max(0, Number.isFinite(p.confiance) ? p.confiance : 0)),
    });
  }
  return { produits };
}

// ---------------------------------------------------------------------------
// 2. Compréhension d'une envie écrite (« un gâteau au chocolat sans œufs pour 8 »)
// ---------------------------------------------------------------------------

/** Schéma demandé au modèle pour une envie. */
const SchemaEnvieModele = z.object({
  recherche: z.string().describe("Mots-clés du plat à chercher, sans les contraintes : « gâteau chocolat »"),
  regimes: z.array(z.enum(REGIMES_ENUM)).describe("Régimes demandés explicitement"),
  exclusions: z.array(z.string()).describe("Ingrédients à éviter cités par la personne, au singulier"),
  portions: z.number().nullable().describe("Nombre de personnes, ou null"),
  tempsMax: z.number().nullable().describe("Temps maximal en minutes, ou null"),
  categorie: z.enum(CATEGORIES).nullable().describe("Catégorie du plat, ou null si on ne sait pas"),
});

/** Envie comprise : texte de recherche et filtres. */
export type EnvieComprise = {
  recherche: string;
  regimes: Regime[];
  exclusions: string[];
  portions: number | null;
  tempsMax: number | null;
  categorie: Categorie | null;
};

/** Consignes données au modèle pour comprendre une envie. */
const CONSIGNES_ENVIE = `Tu analyses la demande d'un cuisinier amateur sur Recettio (en français, parfois avec des mots shimaoré).
Extrais :
- recherche : 1 à 4 mots-clés du plat (sans « recette », sans les contraintes), ex. « gâteau chocolat », « poisson coco ».
- regimes parmi : vegetarien, vegan, sans-gluten, sans-lactose, sans-oeuf, sans-porc (seulement s'ils sont demandés ; « sans œufs » → sans-oeuf ; « sans lait » → sans-lactose ; « halal » → sans-porc).
- exclusions : ingrédients à éviter cités (« sans arachide » → « Arachide »).
- portions : nombre de personnes s'il est donné.
- tempsMax : en minutes s'il est donné (« rapide » → 30).
- categorie : entree, plat, dessert, petit-dejeuner, accompagnement ou boisson ; null si incertain.
Exemple : « gâteau au chocolat sans œufs ni gluten pour 8 » → recherche « gâteau chocolat », regimes [sans-oeuf, sans-gluten], portions 8, categorie dessert.`;

/** Envies déjà analysées (1 h, 500 au plus) : recharger la page des résultats ne relance pas l'IA. */
const memoireEnvies = new Map<string, { envie: EnvieComprise; expire: number }>();

/** Analyse une envie écrite et la transforme en critères de recherche. */
export async function comprendreEnvie(texte: string): Promise<EnvieComprise> {
  const propre = texte.replace(/\s+/g, " ").trim().slice(0, 300);
  if (!propre) return { recherche: "", regimes: [], exclusions: [], portions: null, tempsMax: null, categorie: null };
  const cle = propre.toLocaleLowerCase("fr-FR");
  const connue = memoireEnvies.get(cle);
  if (connue && connue.expire > Date.now()) return connue.envie;

  const envie = await analyserEnvie(propre);
  if (memoireEnvies.size >= 500) {
    const plusAncienne = memoireEnvies.keys().next();
    if (!plusAncienne.done) memoireEnvies.delete(plusAncienne.value);
  }
  memoireEnvies.set(cle, { envie, expire: Date.now() + 60 * 60 * 1000 });
  return envie;
}

/** Appel au modèle pour une envie, puis contrôle des valeurs renvoyées. */
async function analyserEnvie(propre: string): Promise<EnvieComprise> {
  const brut = await demanderObjet(SchemaEnvieModele, CONSIGNES_ENVIE, [{ type: "text", text: propre }]);
  const entier = (n: number | null, min: number, max: number) =>
    n !== null && Number.isFinite(n) ? Math.min(max, Math.max(min, Math.round(n))) : null;
  return {
    recherche: brut.recherche.replace(/\s+/g, " ").trim().slice(0, 80),
    regimes: [...new Set(brut.regimes)],
    exclusions: [...new Set(brut.exclusions.map(nettoyerNom).filter((e) => e.length > 1))].slice(0, 10),
    portions: entier(brut.portions, 1, 50),
    tempsMax: entier(brut.tempsMax, 5, 1440),
    categorie: brut.categorie,
  };
}

// ---------------------------------------------------------------------------
// 3. Génération d'une recette complète
// ---------------------------------------------------------------------------

/** Schéma demandé au modèle pour une recette (sans bornes : contrôlées ensuite par SchemaRecette). */
const SchemaRecetteModele = z.object({
  titre: z.string().describe("Nom du plat, 3 à 120 caractères"),
  description: z.string().describe("Une ou deux phrases appétissantes, 600 caractères au plus"),
  origine: z.string().describe("Pays ou région d'inspiration : « Mayotte », « Inde », « France »…"),
  categorie: z.enum(CATEGORIES),
  temps_min: z.number().describe("Temps total en minutes"),
  difficulte: z.enum(DIFFICULTES),
  portions: z.number().describe("Nombre de portions"),
  ingredients: z.array(
    z.object({
      nom: z.string().describe("Nom simple au singulier : « Tomate », « Poulet », « Lait de coco »"),
      quantite: z.number().nullable().describe("Quantité, ou null (« sel », « à goût »)"),
      unite: z.string().describe("« g », « ml », « c. à soupe », « pièce »… ou chaîne vide"),
      optionnel: z.boolean(),
    }),
  ),
  etapes: z.array(
    z.object({
      texte: z.string().describe("Une action claire, au tutoiement"),
      minuteur_s: z.number().nullable().describe("Durée en secondes si l'étape demande d'attendre (cuisson, repos), sinon null"),
    }),
  ),
  a_preparer: z.array(z.string()).describe("Préparations à faire avant de commencer (marinade, trempage…), souvent vide"),
});

/** Recette générée et validée, prête à être enregistrée. */
export const SchemaRecette = z.object({
  titre: z.string().trim().min(3).max(120),
  description: z.string().trim().max(600),
  origine: z.string().trim().max(60),
  categorie: z.enum(CATEGORIES),
  temps_min: z.number().int().min(1).max(1440),
  difficulte: z.enum(DIFFICULTES),
  portions: z.number().int().min(1).max(50),
  ingredients: z
    .array(
      z.object({
        nom: z.string().trim().min(1).max(80),
        quantite: z.number().positive().max(100000).nullable(),
        unite: z.string().trim().max(20),
        optionnel: z.boolean(),
      }),
    )
    .min(1)
    .max(30),
  etapes: z
    .array(z.object({ texte: z.string().trim().min(1).max(1000), minuteur_s: z.number().int().min(1).max(86400).optional() }))
    .min(1)
    .max(20),
  a_preparer: z.array(z.string().trim().min(1).max(200)).max(10),
});

/** Recette générée par l'IA (validée par SchemaRecette). */
export type RecetteGeneree = z.infer<typeof SchemaRecette>;

/**
 * Ce que l'on demande à l'IA pour inventer une recette.
 * catalogue (facultatif) : noms des ingrédients connus de Recettio, pour que l'IA les reprenne tels quels
 * (un ingrédient hors catalogue empêche la base de garantir les régimes de la recette).
 */
export type EntreeRecette = { produits: string[]; envie: string; regimes: Regime[]; exclusions: string[]; portions: number; catalogue?: string[] };

/** Consignes données au modèle pour inventer une recette. */
const CONSIGNES_RECETTE = `Tu es le chef de Recettio, site de cuisine de Mayotte ouvert aux cuisines du monde.
Tu écris en français, au tutoiement, avec un ton simple et chaleureux.
Règles impératives :
- Utilise EN PRIORITÉ les produits donnés ; ajoute le moins possible d'autres ingrédients (sel, poivre, huile, eau sont permis).
- Quantités réalistes pour le nombre de portions demandé, en unités courantes (g, kg, ml, l, c. à soupe, c. à café, pièce, gousse, pincée).
- Sécurité alimentaire : volaille et porc toujours bien cuits (à cœur, plus de rosé), poisson et œufs cuits correctement, précise les temps de cuisson.
- Respecte STRICTEMENT les régimes demandés (vegetarien : ni viande ni poisson ; vegan : aucun produit animal ; sans-gluten : ni blé, ni farine de blé, ni pâtes, ni pain ordinaire ; sans-lactose : ni lait, beurre, crème, fromage ; sans-oeuf : aucun œuf ; sans-porc : ni porc, lardons, jambon).
- N'utilise JAMAIS un ingrédient exclu ni un allergène exclu, même en petite quantité ou en option.
- Noms d'ingrédients simples, au singulier, sans marque ni précision inutile : « Tomate », « Poulet », « Lait de coco », « Oignon », « Riz ».
- 1 à 30 ingrédients, 1 à 20 étapes courtes et concrètes ; minuteur_s seulement pour les cuissons ou repos (en secondes).
- temps_min = temps total réaliste en minutes.`;

/** Invente une recette à partir des produits, de l'envie et des contraintes ; renvoie une recette validée. */
export async function genererRecette(entree: EntreeRecette): Promise<RecetteGeneree> {
  const lignes = [
    entree.produits.length ? `Produits disponibles : ${entree.produits.slice(0, 40).join(", ")}.` : "Aucun produit précisé.",
    entree.envie.trim() ? `Envie : ${entree.envie.trim().slice(0, 300)}.` : "",
    `Portions : ${Math.min(50, Math.max(1, Math.round(entree.portions)))}.`,
    entree.regimes.length ? `Régimes à respecter : ${entree.regimes.join(", ")}.` : "Aucun régime particulier.",
    entree.exclusions.length ? `Ingrédients et allergènes INTERDITS : ${entree.exclusions.slice(0, 20).join(", ")}.` : "",
    entree.catalogue?.length
      ? `Noms d'ingrédients du catalogue Recettio : reprends EXACTEMENT ces noms dès que l'ingrédient y figure : ${entree.catalogue.slice(0, 800).join(" ; ")}.`
      : "",
  ].filter(Boolean);
  const brut = await demanderObjet(SchemaRecetteModele, CONSIGNES_RECETTE, [{ type: "text", text: lignes.join("\n") }]);

  // Mise en forme avant la validation stricte : arrondis, minuteurs nuls retirés, listes bornées.
  const candidat = {
    titre: brut.titre.trim(),
    description: brut.description.trim().slice(0, 600),
    origine: brut.origine.trim().slice(0, 60),
    categorie: brut.categorie,
    temps_min: Math.round(brut.temps_min),
    difficulte: brut.difficulte,
    portions: Math.round(brut.portions),
    ingredients: brut.ingredients.slice(0, 30).map((i) => ({
      nom: nettoyerNom(i.nom),
      quantite: i.quantite !== null && i.quantite > 0 ? Math.round(i.quantite * 100) / 100 : null,
      unite: i.unite.trim().slice(0, 20),
      optionnel: i.optionnel,
    })),
    etapes: brut.etapes.slice(0, 20).map((e) => ({
      texte: e.texte.trim(),
      ...(e.minuteur_s !== null && e.minuteur_s >= 1 ? { minuteur_s: Math.round(e.minuteur_s) } : {}),
    })),
    a_preparer: brut.a_preparer.map((t) => t.trim()).filter(Boolean).slice(0, 10),
  };
  const valide = SchemaRecette.safeParse(candidat);
  if (!valide.success) throw traduireErreur(valide.error);
  return valide.data;
}
