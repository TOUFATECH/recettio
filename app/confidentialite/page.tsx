// Politique de confidentialité (RGPD) : données collectées, finalités, photos analysées par IA puis supprimées,
// cookies strictement nécessaires, durées de conservation et droits des membres.
import Link from "next/link";
import { metadataPour } from "@/lib/seo";
import ACompleter from "@/components/compte/ACompleter";
import styles from "@/components/compte/legal.module.scss";

/** Titre et description de la page (seo/mots-cles.json). */
export const metadata = metadataPour("/confidentialite");

/** Page de la politique de confidentialité. */
export default function PageConfidentialite() {
  return (
    <main className={`conteneur ${styles.page}`}>
      <h1>Politique de confidentialité</h1>
      <p>
        Cette politique de confidentialité explique, simplement, quelles données Recettio enregistre, pourquoi, combien de temps,
        et comment tu gardes la main dessus.
      </p>
      <p className={styles.maj}>Dernière mise à jour : 2 décembre 2026.</p>

      <section className={`tuile ${styles.section}`} aria-labelledby="titre-responsable">
        <h2 id="titre-responsable">Qui est responsable de tes données ?</h2>
        <p>
          TOUFATECH SARL (Mayotte), éditeur de Recettio (voir les <Link href="/mentions-legales">mentions légales</Link>).
          Contact pour toute question sur tes données : <ACompleter>e-mail de contact</ACompleter>.
        </p>
      </section>

      <section className={`tuile ${styles.section}`} aria-labelledby="titre-donnees">
        <h2 id="titre-donnees">Les données que nous enregistrons</h2>
        <ul>
          <li><strong>Compte</strong> : adresse e-mail, pseudo et mot de passe (enregistré chiffré, illisible même pour nous).</li>
          <li>
            <strong>Régimes et allergies</strong> : facultatifs. Ils peuvent révéler des informations sur ta santé ou tes convictions :
            ils ne sont enregistrés qu'avec ton <strong>accord explicite</strong> (case à cocher dans ton compte), servent uniquement à filtrer
            les recettes, et tu peux les modifier ou les effacer à tout moment depuis <Link href="/compte">ton compte</Link>.
          </li>
          <li><strong>Stock (garde-manger)</strong> : les produits que tu notes, leurs quantités et dates de péremption.</li>
          <li><strong>Liste de courses</strong> : les produits à acheter et la recette dont ils viennent.</li>
          <li><strong>Commandes</strong> : produits, mode de retrait ou de livraison, adresse de livraison, créneau, téléphone et note.</li>
          <li><strong>Recettes</strong> : celles que tu publies (texte, photos, pseudo affiché publiquement), tes favoris et tes « j'aime ».</li>
          <li><strong>Utilisation de l'IA</strong> : le nombre d'analyses par jour, pour limiter les abus.</li>
        </ul>
      </section>

      <section className={`tuile ${styles.section}`} aria-labelledby="titre-photos">
        <h2 id="titre-photos">Les photos de tes produits</h2>
        <p>
          Quand tu prends tes produits en photo, l'image est envoyée à un service d'intelligence artificielle (Anthropic) uniquement pour
          reconnaître les produits. <strong>La photo est ensuite supprimée : elle n'est jamais conservée</strong>, ni par Recettio, ni pour
          entraîner l'IA. Seule la liste des produits reconnus t'est renvoyée.
        </p>
        <p>
          Anthropic étant établi aux États-Unis, cet envoi constitue un transfert hors de l'Union européenne, encadré par des garanties
          contractuelles <ACompleter verbe="À VÉRIFIER">clauses contractuelles types de l'accord de traitement Anthropic</ACompleter>.
          Évite de photographier des personnes ou des documents personnels.
        </p>
      </section>

      <section className={`tuile ${styles.section}`} aria-labelledby="titre-usage">
        <h2 id="titre-usage">Pourquoi, et ce que nous ne faisons jamais</h2>
        <ul>
          <li>Faire fonctionner ton compte, ton stock, ta liste de courses et tes commandes (exécution du service que tu as demandé).</li>
          <li>Filtrer les recettes selon tes régimes et allergies (avec ton consentement).</li>
          <li>Sécuriser le site et limiter les abus (intérêt légitime).</li>
        </ul>
        <p>
          <strong>Aucune publicité, aucune revente, aucun pistage</strong> : tes données ne sont ni vendues, ni louées, ni partagées à des
          fins commerciales. Elles sont hébergées sur notre serveur (VPS Hostinger) et accessibles seulement à l'équipe Recettio, pour
          traiter tes commandes et répondre à tes demandes.
        </p>
      </section>

      <section className={`tuile ${styles.section}`} aria-labelledby="titre-cookies">
        <h2 id="titre-cookies">Cookies</h2>
        <p>
          Recettio n'utilise que des cookies <strong>strictement nécessaires</strong> : ceux qui gardent ta session ouverte quand tu es connecté
          (et ton choix de thème clair ou sombre, enregistré dans ton navigateur). Aucun cookie de mesure d'audience ni de publicité :
          c'est pourquoi aucune bannière de consentement ne s'affiche.
        </p>
      </section>

      <section className={`tuile ${styles.section}`} aria-labelledby="titre-duree">
        <h2 id="titre-duree">Combien de temps ?</h2>
        <ul>
          <li>Compte, préférences, stock, liste de courses, recettes et favoris : jusqu'à la suppression de ton compte.</li>
          <li>
            Commandes : 3 ans après la commande <ACompleter verbe="À VALIDER">par le comptable</ACompleter>, puis supprimées. Elles sont effacées
            plus tôt si tu supprimes ton compte, sauf obligation légale de conservation.
          </li>
          <li>Photos de produits : aucune conservation (supprimées après l'analyse).</li>
        </ul>
      </section>

      <section className={`tuile ${styles.section}`} aria-labelledby="titre-droits">
        <h2 id="titre-droits">Tes droits</h2>
        <ul>
          <li><strong>Accès et rectification</strong> : tes informations sont visibles et modifiables dans <Link href="/compte">ton compte</Link>.</li>
          <li>
            <strong>Effacement</strong> : le bouton « Supprimer mon compte » de ton compte efface définitivement ton compte et toutes tes données
            (stock, courses, commandes, favoris, recettes publiées et leurs photos).
          </li>
          <li><strong>Portabilité</strong> : sur demande par e-mail, nous t'envoyons une copie de tes données dans un format lisible.</li>
          <li><strong>Retrait du consentement</strong> : décoche tes régimes et allergies dans ton compte, à tout moment.</li>
          <li>
            <strong>Réclamation</strong> : si tu estimes que tes droits ne sont pas respectés, tu peux saisir la CNIL (Commission nationale de
            l'informatique et des libertés, cnil.fr).
          </li>
        </ul>
        <p>Pour exercer ces droits : <ACompleter>e-mail de contact</ACompleter>. Nous répondons sous un mois au plus.</p>
      </section>
    </main>
  );
}
