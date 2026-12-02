// Page « Mot de passe oublié » : envoi d'un lien de réinitialisation par e-mail.
import { metadataPour } from "@/lib/seo";
import FormulaireOubli from "@/components/compte/FormulaireOubli";
import styles from "@/components/compte/auth.module.scss";

/** Titre et description de la page (non indexée, seo/mots-cles.json). */
export const metadata = metadataPour("/mot-de-passe-oublie");

/** Page de demande de nouveau mot de passe. */
export default function PageMotDePasseOublie() {
  return (
    <main className="conteneur">
      <section className={`tuile ${styles.cadre}`} aria-labelledby="titre-oubli">
        <h1 id="titre-oubli">Mot de passe oublié ?</h1>
        <p>Mot de passe oublié : pas de souci. Écris l'adresse e-mail de ton compte, tu recevras un lien pour en choisir un nouveau.</p>
        <FormulaireOubli />
      </section>
    </main>
  );
}
