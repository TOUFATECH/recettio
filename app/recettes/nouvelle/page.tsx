// Page « Publier une recette » : formulaire de création réservé aux membres (le proxy renvoie les visiteurs
// vers la connexion ; exigerMembre le vérifie aussi côté serveur).
import FormulaireRecette from "@/components/recettes/FormulaireRecette";
import { metadataPour } from "@/lib/seo";
import { exigerMembre } from "@/lib/session";
import styles from "../formulaire-page.module.scss";

/** Titre et description de la page (non indexée, voir seo/mots-cles.json). */
export const metadata = metadataPour("/recettes/nouvelle");

/** Page de création d'une recette. */
export default async function PageNouvelleRecette() {
  const membre = await exigerMembre("/recettes/nouvelle");
  return (
    <main className={`conteneur ${styles.page}`}>
      <h1>Publier une recette</h1>
      <p className={styles.intro}>
        Publier une recette sur Recettio, c'est partager un plat de chez toi ou d'ailleurs avec toute la communauté.
        Écris les ingrédients et les étapes : on s'occupe de calculer les régimes et les allergènes.
      </p>
      <FormulaireRecette auteurId={membre.id} />
    </main>
  );
}
