// Page « Modifier ma recette » : réservée à l'auteur (sinon 404), formulaire prérempli.
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Icone from "@/components/Icone";
import FormulaireRecette from "@/components/recettes/FormulaireRecette";
import { COLONNES_INGREDIENTS, versIngredientFiche, type LigneIngredientBase } from "@/components/recettes/ingredients";
import { marque } from "@/lib/seo";
import { exigerMembre } from "@/lib/session";
import { clientServeur } from "@/lib/supabase/serveur";
import { chargerRecette } from "../donnees";
import styles from "../../formulaire-page.module.scss";

/** Paramètres de l'adresse /recettes/[slug]/modifier. */
type Props = { params: Promise<{ slug: string }> };

/** Titre de l'onglet ; page personnelle, non indexée. */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const recette = await chargerRecette(slug);
  return {
    title: recette ? `Modifier : ${recette.titre} | ${marque}` : `Recette introuvable | ${marque}`,
    robots: { index: false, follow: false },
  };
}

/** Page de modification d'une recette par son auteur. */
export default async function PageModifierRecette({ params }: Props) {
  const { slug } = await params;
  const membre = await exigerMembre(`/recettes/${slug}/modifier`);
  const recette = await chargerRecette(slug);
  // Recette d'un autre membre ou du catalogue Recettio : on fait comme si elle n'existait pas.
  if (!recette || recette.auteur_id !== membre.id || recette.source === "recettio") notFound();

  const supabase = await clientServeur();
  const { data: lignes } = await supabase.from("recette_ingredients").select(COLONNES_INGREDIENTS).eq("recette_id", recette.id).order("ordre");
  const ingredients = ((lignes ?? []) as LigneIngredientBase[]).map(versIngredientFiche);

  return (
    <main className={`conteneur ${styles.page}`}>
      <p>
        <Link href={`/recettes/${recette.slug}`} className="bouton petit bouton-secondaire"><Icone nom="retour" />Retour à la recette</Link>
      </p>
      <h1>Modifier ma recette</h1>
      <p className={styles.intro}>« {recette.titre} » : corrige ce que tu veux, puis enregistre. L'adresse de la page ne change pas.</p>
      <FormulaireRecette
        auteurId={membre.id}
        recette={{
          id: recette.id,
          slug: recette.slug,
          titre: recette.titre,
          description: recette.description,
          origine: recette.origine,
          categorie: recette.categorie,
          temps_min: recette.temps_min,
          difficulte: recette.difficulte,
          portions: recette.portions,
          image_url: recette.image_url,
          etapes: recette.etapes,
          a_preparer: recette.a_preparer,
          publiee: recette.publiee,
          ingredients: ingredients.map(({ nom, quantite, unite, optionnel }) => ({ nom, quantite, unite, optionnel })),
        }}
      />
    </main>
  );
}
