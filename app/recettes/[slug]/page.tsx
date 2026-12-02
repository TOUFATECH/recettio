// Fiche d'une recette (maquette mobile validée) : grande photo, titre, temps · personnes · difficulté, origine,
// régimes et allergènes, ingrédients selon le stock du membre, étapes, J'aime, favori, courses, partage,
// et données structurées schema.org Recipe pour les moteurs de recherche.
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import Icone from "@/components/Icone";
import BoutonPublier from "@/components/recettes/BoutonPublier";
import BoutonSupprimer from "@/components/recettes/BoutonSupprimer";
import IngredientsRecette from "@/components/recettes/IngredientsRecette";
import Reactions from "@/components/recettes/Reactions";
import {
  COLONNES_INGREDIENTS, versIngredientFiche, type IngredientFiche, type LigneIngredientBase, type ProduitDuStock,
} from "@/components/recettes/ingredients";
import { LIBELLES_ALLERGENES, LIBELLES_CATEGORIES, LIBELLES_DIFFICULTE, LIBELLES_REGIMES, formaterDuree, formaterQuantite } from "@/lib/format";
import { marque, metadataRecette, urlDuSite } from "@/lib/seo";
import { membreCourant } from "@/lib/session";
import { clientServeur } from "@/lib/supabase/serveur";
import type { Recette } from "@/types/base";
import { chargerRecette } from "./donnees";
import styles from "./fiche.module.scss";

/** Paramètres de l'adresse /recettes/[slug]. */
type Props = { params: Promise<{ slug: string }> };

/** Titre, description, Open Graph (photo) ; une recette privée n'est pas indexée. */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const recette = await chargerRecette(slug);
  if (!recette) return { title: `Recette introuvable | ${marque}`, robots: { index: false, follow: true } };
  return metadataRecette(recette);
}

/** Durée ISO 8601 pour schema.org : 90 → « PT1H30M ». */
function dureeIso(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `PT${h ? `${h}H` : ""}${m || !h ? `${m}M` : ""}`;
}

/** Données structurées schema.org Recipe (résultats enrichis des moteurs de recherche). */
function donneesStructurees(r: Recette, ingredients: IngredientFiche[], adresse: string) {
  return {
    "@context": "https://schema.org",
    "@type": "Recipe",
    name: r.titre,
    description: r.description || undefined,
    image: r.image_url ? [new URL(r.image_url, urlDuSite).toString()] : undefined,
    url: adresse,
    recipeIngredient: ingredients.map((i) => [formaterQuantite(i.quantite, i.unite), i.nom].filter(Boolean).join(" ")),
    recipeInstructions: r.etapes.map((e, n) => ({ "@type": "HowToStep", position: n + 1, text: e.texte })),
    totalTime: dureeIso(r.temps_min),
    recipeYield: `${r.portions} personne${r.portions > 1 ? "s" : ""}`,
    recipeCategory: LIBELLES_CATEGORIES[r.categorie],
    recipeCuisine: r.origine || undefined,
    keywords: r.regimes.map((x) => LIBELLES_REGIMES[x]).join(", ") || undefined,
    author: r.source === "recettio" || !r.auteur_pseudo ? { "@type": "Organization", name: marque } : { "@type": "Person", name: r.auteur_pseudo },
    datePublished: r.cree_le,
  };
}

/** Page de la recette. */
export default async function PageRecette({ params }: Props) {
  const { slug } = await params;
  const recette = await chargerRecette(slug);
  if (!recette) notFound();

  const supabase = await clientServeur();
  const membre = await membreCourant();
  const [{ data: lignes }, stock, like, favori] = await Promise.all([
    supabase.from("recette_ingredients").select(COLONNES_INGREDIENTS).eq("recette_id", recette.id).order("ordre"),
    membre ? supabase.from("stock").select("ingredient_id, nom") : Promise.resolve({ data: null }),
    membre ? supabase.from("likes").select("recette_id").eq("recette_id", recette.id).maybeSingle() : Promise.resolve({ data: null }),
    membre ? supabase.from("favoris").select("recette_id").eq("recette_id", recette.id).maybeSingle() : Promise.resolve({ data: null }),
  ]);
  const ingredients = ((lignes ?? []) as LigneIngredientBase[]).map(versIngredientFiche);
  const auteur = membre !== null && recette.auteur_id === membre.id && recette.source !== "recettio";
  const adresse = new URL(`/recettes/${recette.slug}`, urlDuSite).toString();
  // « < » échappé : le texte d'une recette ne peut pas fermer la balise <script>.
  const jsonLd = JSON.stringify(donneesStructurees(recette, ingredients, adresse)).replace(/</g, "\\u003c");

  return (
    <main className={`conteneur ${styles.fiche}`}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />

      <div className={styles.colonnePrincipale}>
        <div className={styles.photo}>
          {recette.image_url ? (
            <Image
              src={recette.image_url}
              alt={`Photo du plat : ${recette.titre}`}
              fill
              priority
              sizes="(min-width: 64em) 55vw, 100vw"
            />
          ) : (
            <div className="sans-photo" aria-hidden="true">
              <Icone nom="toque" />
              <span>{recette.titre}</span>
            </div>
          )}
          <Link href="/recettes" className={`bouton-icone ${styles.retour}`} aria-label="Retour aux recettes">
            <Icone nom="retour" />
          </Link>
        </div>

        <header className={styles.entete}>
          <div className={styles.titre}>
            {!recette.publiee && <span className="badge neutre">Privée : visible par toi seul</span>}
            <h1>{recette.titre}</h1>
            <p className={styles.meta}>
              <span className="ligne"><Icone nom="horloge" taille={18} />{formaterDuree(recette.temps_min)}</span>
              <span aria-hidden="true">·</span>
              <span className="ligne"><Icone nom="personnes" taille={18} />{recette.portions} personne{recette.portions > 1 ? "s" : ""}</span>
              <span aria-hidden="true">·</span>
              <span>{LIBELLES_DIFFICULTE[recette.difficulte]}</span>
            </p>
            {recette.origine && (
              <p className={`ligne ${styles.origine}`}>
                <Icone nom="pin" taille={18} />
                <Link href={`/recettes?origine=${encodeURIComponent(recette.origine)}`}>{recette.origine}</Link>
                <span className="texte-doux">· {LIBELLES_CATEGORIES[recette.categorie]}</span>
              </p>
            )}
          </div>
          <Reactions
            recetteId={recette.id}
            slug={recette.slug}
            likesCount={recette.likes_count}
            membre={membre ? { aime: Boolean(like.data), favori: Boolean(favori.data) } : null}
          />
        </header>

        {recette.source === "ia" && (
          <div className={`message ${styles.ia}`} role="note">
            <p className="ligne"><Icone nom="etincelles" />Recette créée par l'IA pour toi : vérifie les quantités et les cuissons.</p>
            {auteur && <BoutonPublier recetteId={recette.id} publiee={recette.publiee} />}
          </div>
        )}

        {recette.description && <p className={styles.description}>{recette.description}</p>}

        <p className="texte-doux">
          {recette.source === "recettio" ? "Recette Recettio" : `par ${recette.auteur_pseudo ?? "un membre"}`}
        </p>

        {recette.regimes.length > 0 && (
          <ul className="puces" aria-label="Régimes compatibles">
            {recette.regimes.map((r) => (
              <li key={r} className="badge"><Icone nom="feuille" />{LIBELLES_REGIMES[r]}</li>
            ))}
          </ul>
        )}

        {recette.allergenes.length > 0 && (
          <div className={styles.allergenes}>
            <p className="ligne">
              <Icone nom="attention" />
              <strong>Allergènes :</strong>
              {recette.allergenes.map((a) => LIBELLES_ALLERGENES[a] ?? a).join(", ")}
            </p>
            <p className="texte-doux">Vérifie toujours les étiquettes de tes produits.</p>
          </div>
        )}

        {auteur && (
          <div className={styles.auteur}>
            <h2 className="visuellement-cache">Gérer ma recette</h2>
            <Link href={`/recettes/${recette.slug}/modifier`} className="bouton petit bouton-secondaire"><Icone nom="crayon" />Modifier</Link>
            {recette.source !== "ia" && <BoutonPublier recetteId={recette.id} publiee={recette.publiee} />}
            <BoutonSupprimer recetteId={recette.id} titre={recette.titre} />
          </div>
        )}
      </div>

      <div className={styles.colonneIngredients}>
        <IngredientsRecette
          recette={{ id: recette.id, slug: recette.slug, titre: recette.titre, portions: recette.portions, etapes: recette.etapes, a_preparer: recette.a_preparer }}
          ingredients={ingredients}
          stock={membre ? ((stock.data ?? []) as ProduitDuStock[]) : null}
          adresse={adresse}
        />
      </div>
    </main>
  );
}
