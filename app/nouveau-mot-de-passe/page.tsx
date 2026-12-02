// Page « Nouveau mot de passe » : atteinte par le lien reçu par e-mail (la session est ouverte par /auth/confirmer).
import Link from "next/link";
import { metadataPour } from "@/lib/seo";
import { membreCourant } from "@/lib/session";
import FormulaireNouveauMotDePasse from "@/components/compte/FormulaireNouveauMotDePasse";
import styles from "@/components/compte/auth.module.scss";

/** Titre et description de la page (non indexée, seo/mots-cles.json). */
export const metadata = metadataPour("/nouveau-mot-de-passe");

/** Formulaire de nouveau mot de passe, ou explication si le lien a expiré (pas de session). */
export default async function PageNouveauMotDePasse() {
  const membre = await membreCourant();
  return (
    <main className="conteneur">
      <section className={`tuile ${styles.cadre}`} aria-labelledby="titre-nouveau-mdp">
        <h1 id="titre-nouveau-mdp">Choisis ton nouveau mot de passe</h1>
        {membre ? (
          <>
            <p>Ton nouveau mot de passe remplacera l'ancien pour le compte {membre.email}.</p>
            <FormulaireNouveauMotDePasse lienApres={{ href: "/compte", texte: "Aller à mon compte" }} />
          </>
        ) : (
          <>
            <p>Pour choisir un nouveau mot de passe, ouvre le lien reçu par e-mail. Il a peut-être expiré : redemande-en un, c'est rapide.</p>
            <Link href="/mot-de-passe-oublie" className="bouton">Recevoir un nouveau lien</Link>
          </>
        )}
      </section>
    </main>
  );
}
