// Espace « Mon compte » : e-mail, préférences (pseudo, régimes, allergies, langue), liens rapides,
// mot de passe, déconnexion et suppression du compte (RGPD).
import Link from "next/link";
import Icone, { type NomIcone } from "@/components/Icone";
import { metadataPour } from "@/lib/seo";
import { exigerMembre } from "@/lib/session";
import { estRegime } from "@/lib/format";
import { deconnecter } from "@/app/auth/actions";
import FormulaireProfil from "@/components/compte/FormulaireProfil";
import FormulaireNouveauMotDePasse from "@/components/compte/FormulaireNouveauMotDePasse";
import SuppressionCompte from "@/components/compte/SuppressionCompte";
import styles from "./compte.module.scss";

/** Titre et description de la page (non indexée, seo/mots-cles.json). */
export const metadata = metadataPour("/compte");

/** Raccourcis vers les espaces personnels du membre. */
const RACCOURCIS: { href: string; texte: string; icone: NomIcone }[] = [
  { href: "/mes-recettes", texte: "Mes recettes", icone: "toque" },
  { href: "/favoris", texte: "Favoris", icone: "coeur" },
  { href: "/commandes", texte: "Commandes", icone: "camion" },
  { href: "/stock", texte: "Mon stock", icone: "boite" },
  { href: "/courses", texte: "Mes courses", icone: "panier" },
];

/** Page du compte (réservée aux membres connectés). */
export default async function PageCompte() {
  const membre = await exigerMembre("/compte");
  const profil = membre.profil;
  const pseudo = profil?.pseudo ?? "";

  return (
    <main className={`conteneur ${styles.page}`}>
      <section className={`tuile accent ${styles.entete}`} aria-labelledby="titre-compte">
        <p className="surtitre">Espace membre</p>
        <h1 id="titre-compte">Mon compte Recettio</h1>
        <p>
          Bienvenue {pseudo || "sur ton espace"} ! Depuis mon compte Recettio, je règle mes préférences et je retrouve mes listes.
          <br />
          Adresse e-mail : <strong>{membre.email}</strong>
        </p>
      </section>

      <nav aria-label="Mes espaces" className={styles.raccourcis}>
        {RACCOURCIS.map((r) => (
          <Link key={r.href} href={r.href} className="tuile">
            <Icone nom={r.icone} taille={28} />
            <span>{r.texte}</span>
          </Link>
        ))}
      </nav>

      <section className="tuile" aria-labelledby="titre-preferences">
        <h2 id="titre-preferences">Mes préférences</h2>
        {profil ? (
          <FormulaireProfil pseudo={pseudo} regimes={profil.regimes.filter(estRegime)} allergies={profil.allergies} />
        ) : (
          <p className="message erreur">Ton profil n'a pas pu être chargé. Recharge la page dans un instant.</p>
        )}
      </section>

      <section className="tuile" aria-labelledby="titre-securite">
        <h2 id="titre-securite">Sécurité</h2>
        <details className={styles.depliant}>
          <summary>Changer de mot de passe</summary>
          <FormulaireNouveauMotDePasse />
        </details>
        <form action={deconnecter}>
          <button type="submit" className="bouton bouton-secondaire">
            <Icone nom="sortie" />Me déconnecter
          </button>
        </form>
      </section>

      <section className={`tuile ${styles.danger}`} aria-labelledby="titre-suppression">
        <h2 id="titre-suppression">Supprimer mon compte</h2>
        <SuppressionCompte />
        <p className="texte-doux">
          Besoin d'aide ou d'une copie de tes données ? Écris-nous : <strong>[À COMPLÉTER : e-mail de contact]</strong>.
          Voir aussi la <Link href="/confidentialite">politique de confidentialité</Link>.
        </p>
      </section>
    </main>
  );
}
