// Mentions légales de Recettio : éditeur (TOUFATECH SARL, Mayotte), hébergement, propriété intellectuelle.
// Les informations manquantes sont signalées par [À COMPLÉTER : …].
import Link from "next/link";
import { metadataPour } from "@/lib/seo";
import ACompleter from "@/components/compte/ACompleter";
import styles from "@/components/compte/legal.module.scss";

/** Titre et description de la page (seo/mots-cles.json). */
export const metadata = metadataPour("/mentions-legales");

/** Page des mentions légales. */
export default function PageMentionsLegales() {
  return (
    <main className={`conteneur ${styles.page}`}>
      <h1>Mentions légales Recettio</h1>
      <p>Les mentions légales Recettio présentent l'éditeur du site, son hébergeur et les règles de propriété intellectuelle.</p>
      <p className={styles.maj}>Dernière mise à jour : 2 décembre 2026.</p>

      <section className={`tuile ${styles.section}`} aria-labelledby="titre-editeur">
        <h2 id="titre-editeur">Éditeur du site</h2>
        <p>Recettio est un service édité par <strong>TOUFATECH SARL</strong>, société établie à Mayotte.</p>
        <ul>
          <li>SIREN : <ACompleter>numéro SIREN</ACompleter></li>
          <li>Immatriculation : <ACompleter>RCS Mamoudzou, numéro</ACompleter></li>
          <li>Capital social : <ACompleter>montant du capital</ACompleter></li>
          <li>Siège social : <ACompleter>adresse postale du siège, Mayotte</ACompleter></li>
          <li>Directeur de la publication : <ACompleter>nom du directeur de la publication</ACompleter></li>
          <li>Contact : <ACompleter>e-mail de contact</ACompleter></li>
        </ul>
      </section>

      <section className={`tuile ${styles.section}`} aria-labelledby="titre-hebergement">
        <h2 id="titre-hebergement">Hébergement</h2>
        <p>
          Le site et sa base de données sont hébergés sur un serveur privé virtuel (VPS) loué auprès de la société <strong>Hostinger</strong>.
        </p>
        <p>Adresse de l'hébergeur : <ACompleter>adresse de l'hébergeur à vérifier</ACompleter></p>
      </section>

      <section className={`tuile ${styles.section}`} aria-labelledby="titre-propriete">
        <h2 id="titre-propriete">Propriété intellectuelle</h2>
        <p>
          La marque Recettio, le logo, la charte graphique, les textes et les photos des recettes du catalogue Recettio sont la propriété de
          TOUFATECH SARL ou utilisés avec l'autorisation de leurs auteurs. Toute reproduction sans autorisation écrite est interdite.
        </p>
        <p>
          Les recettes et photos publiées par les membres restent la propriété de leurs auteurs, qui autorisent Recettio à les afficher sur le site
          (voir les <Link href="/cgu">conditions d'utilisation</Link>).
        </p>
      </section>

      <section className={`tuile ${styles.section}`} aria-labelledby="titre-signaler">
        <h2 id="titre-signaler">Signaler un contenu</h2>
        <p>
          Une recette ou une photo te semble illicite ou porte atteinte à tes droits ? Écris-nous à <ACompleter>e-mail de contact</ACompleter> en
          indiquant l'adresse de la page : nous la retirerons rapidement si nécessaire.
        </p>
        <p>
          Données personnelles : voir la <Link href="/confidentialite">politique de confidentialité</Link>.
        </p>
      </section>
    </main>
  );
}
