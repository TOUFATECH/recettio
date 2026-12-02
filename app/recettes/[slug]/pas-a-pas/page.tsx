// Mode pas-à-pas d'une recette (une étape par écran, minuteurs, lecture à voix haute).
// Page utilitaire : non indexée par les moteurs de recherche (la fiche recette l'est).
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import PasAPas from "@/components/recettes/PasAPas";
import { marque } from "@/lib/seo";
import { chargerRecette } from "../donnees";

/** Paramètres de l'adresse /recettes/[slug]/pas-a-pas. */
type Props = { params: Promise<{ slug: string }> };

/** Titre de l'onglet ; page exclue de l'indexation. */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const recette = await chargerRecette(slug);
  return {
    title: recette ? `Pas-à-pas : ${recette.titre} | ${marque}` : `Recette introuvable | ${marque}`,
    robots: { index: false, follow: false },
    alternates: recette ? { canonical: `/recettes/${recette.slug}` } : undefined,
  };
}

/** Page du mode pas-à-pas. */
export default async function PagePasAPas({ params }: Props) {
  const { slug } = await params;
  const recette = await chargerRecette(slug);
  if (!recette) notFound();
  return (
    <main className="conteneur">
      <PasAPas titre={recette.titre} slug={recette.slug} etapes={recette.etapes} />
    </main>
  );
}
