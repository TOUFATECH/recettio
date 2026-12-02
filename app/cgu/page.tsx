// Conditions générales d'utilisation de Recettio : compte, publication de recettes, recettes générées par l'IA,
// allergies, commandes en test, responsabilité et droit applicable.
import Link from "next/link";
import { metadataPour } from "@/lib/seo";
import ACompleter from "@/components/compte/ACompleter";
import styles from "@/components/compte/legal.module.scss";

/** Titre et description de la page (seo/mots-cles.json). */
export const metadata = metadataPour("/cgu");

/** Page des conditions d'utilisation. */
export default function PageCgu() {
  return (
    <main className={`conteneur ${styles.page}`}>
      <h1>Conditions d'utilisation Recettio</h1>
      <p>
        Ces conditions d'utilisation Recettio fixent les règles du jeu entre toi et TOUFATECH SARL, éditeur du site. En créant un compte,
        tu les acceptes.
      </p>
      <p className={styles.maj}>Dernière mise à jour : 2 décembre 2026.</p>

      <section className={`tuile ${styles.section}`} aria-labelledby="titre-service">
        <h2 id="titre-service">1. Le service</h2>
        <p>
          Recettio t'aide à cuisiner avec ce que tu as : reconnaissance de tes produits (photo ou texte), proposition de recettes, liste de
          courses, gestion de ton garde-manger et commande de courses. La consultation des recettes est libre ; les espaces personnels
          demandent un compte gratuit.
        </p>
      </section>

      <section className={`tuile ${styles.section}`} aria-labelledby="titre-compte-cgu">
        <h2 id="titre-compte-cgu">2. Ton compte</h2>
        <ul>
          <li>Tu fournis une adresse e-mail valide et tu choisis un pseudo respectueux (pas d'usurpation d'identité).</li>
          <li>Ton mot de passe est personnel : garde-le secret. Toute action faite depuis ton compte est réputée faite par toi.</li>
          <li>
            Le service s'adresse aux personnes de 15 ans et plus ; en dessous, avec l'accord d'un parent{" "}
            <ACompleter verbe="À VALIDER">âge minimum</ACompleter>.
          </li>
          <li>Tu peux supprimer ton compte à tout moment depuis <Link href="/compte">ton compte</Link>.</li>
          <li>En cas d'abus (contenus interdits, fraude), nous pouvons suspendre ou supprimer un compte, après t'avoir prévenu sauf urgence.</li>
        </ul>
      </section>

      <section className={`tuile ${styles.section}`} aria-labelledby="titre-publication">
        <h2 id="titre-publication">3. Publication de recettes</h2>
        <ul>
          <li>
            En publiant une recette, tu <strong>garantis avoir les droits</strong> sur les textes et les photos (tu en es l'auteur, ou l'auteur
            t'a autorisé). Ne copie pas les recettes ou photos d'autres sites ou livres.
          </li>
          <li>
            Tu restes propriétaire de tes recettes. Tu autorises Recettio à les afficher gratuitement sur le site, avec ton pseudo, tant
            qu'elles sont en ligne. Tu peux les modifier ou les retirer à tout moment.
          </li>
          <li>
            Sont interdits : contenus illicites, haineux, violents, publicitaires, ou contenant des informations personnelles sur autrui.
          </li>
          <li><strong>Modération</strong> : Recettio peut retirer ou masquer une recette qui ne respecte pas ces règles ou qui nous est signalée.</li>
        </ul>
      </section>

      <section className={`tuile ${styles.section}`} aria-labelledby="titre-ia">
        <h2 id="titre-ia">4. Recettes générées par l'intelligence artificielle</h2>
        <p>
          Certaines recettes et la reconnaissance des produits sont produites par une intelligence artificielle. Elles peuvent contenir des
          erreurs (produit mal reconnu, quantité ou temps de cuisson approximatif). <strong>Vérifie toujours</strong> les ingrédients, les
          cuissons (viandes, poissons, œufs) et les règles d'hygiène avant de cuisiner.
        </p>
      </section>

      <section className={`tuile ${styles.section}`} aria-labelledby="titre-allergies">
        <h2 id="titre-allergies">5. Allergies et régimes</h2>
        <p>
          Les filtres (allergies, végétarien, sans gluten…) sont calculés à partir de notre catalogue d'ingrédients : ils t'aident, mais ne
          remplacent pas ta vigilance. Un produit du commerce peut contenir des traces d'allergènes. <strong>Vérifie toujours les étiquettes</strong>,
          et demande l'avis d'un professionnel de santé en cas d'allergie sévère.
        </p>
      </section>

      <section className={`tuile ${styles.section}`} aria-labelledby="titre-commandes-cgu">
        <h2 id="titre-commandes-cgu">6. Commandes de courses (service en test)</h2>
        <ul>
          <li>
            Le service de commande est <strong>en test</strong> : ta commande est enregistrée, puis l'équipe Recettio te rappelle pour la confirmer
            (disponibilité, prix, créneau). Rien n'est payé en ligne ; aucune commande n'est définitive avant cette confirmation.
          </li>
          <li>Tu peux annuler ta commande depuis la page de suivi tant qu'elle n'a pas été acceptée.</li>
          <li>Les magasins partenaires arrivent bientôt ; leurs conditions de vente te seront alors présentées avant toute commande.</li>
        </ul>
      </section>

      <section className={`tuile ${styles.section}`} aria-labelledby="titre-responsabilite">
        <h2 id="titre-responsabilite">7. Responsabilité</h2>
        <p>
          Nous faisons de notre mieux pour que Recettio fonctionne bien et sans interruption, sans pouvoir le garantir (maintenance, panne).
          Recettio n'est pas responsable de l'usage que tu fais des recettes, ni des contenus publiés par les membres, qui en sont responsables.
          Tu es responsable de ce que tu publies.
        </p>
      </section>

      <section className={`tuile ${styles.section}`} aria-labelledby="titre-droit">
        <h2 id="titre-droit">8. Modifications et droit applicable</h2>
        <p>
          Ces conditions peuvent évoluer : en cas de changement important, tu en seras informé sur le site ou par e-mail. Elles sont soumises
          au <strong>droit français</strong>. En cas de désaccord, écris-nous d'abord à <ACompleter>e-mail de contact</ACompleter> pour trouver
          une solution amiable ; tu peux aussi recourir gratuitement à un médiateur de la consommation{" "}
          <ACompleter>nom et adresse du médiateur</ACompleter>. À défaut, les tribunaux français compétents seront saisis.
        </p>
        <p>
          Voir aussi la <Link href="/confidentialite">politique de confidentialité</Link> et les <Link href="/mentions-legales">mentions légales</Link>.
        </p>
      </section>
    </main>
  );
}
