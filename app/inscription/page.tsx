// Page d'inscription : création d'un compte Recettio (pseudo, e-mail, mot de passe, CGU).
import { redirect } from "next/navigation";
import { metadataPour } from "@/lib/seo";
import { membreCourant } from "@/lib/session";
import { cheminInterne } from "@/app/auth/chemins";
import FormulaireInscription from "@/components/compte/FormulaireInscription";
import styles from "@/components/compte/auth.module.scss";

/** Titre et description de la page (seo/mots-cles.json). */
export const metadata = metadataPour("/inscription");

/** Page d'inscription ; un membre déjà connecté est renvoyé vers son compte. */
export default async function PageInscription({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const suite = cheminInterne(params.suite);
  if (await membreCourant()) redirect(suite ?? "/compte");

  return (
    <main className="conteneur">
      <section className={`tuile ${styles.cadre}`} aria-labelledby="titre-inscription">
        <h1 id="titre-inscription">Créer un compte Recettio</h1>
        <p>Créer un compte Recettio est gratuit : tu gardes ton stock, ta liste de courses et tes recettes favorites, et tu peux publier tes propres recettes.</p>
        <FormulaireInscription suite={suite} />
      </section>
    </main>
  );
}
