// Page 404 : adresse inconnue ou recette supprimée.
import Link from "next/link";
import Icone from "@/components/Icone";

/** Affichée quand la page demandée n'existe pas. */
export default function PageIntrouvable() {
  return (
    <main className="conteneur vide">
      <h1>Cette page n'existe pas (ou plus)</h1>
      <p>La recette a peut-être été retirée par son auteur.</p>
      <p className="ligne centre">
        <Link href="/recettes" className="bouton"><Icone nom="recherche" />Chercher une recette</Link>
      </p>
    </main>
  );
}
