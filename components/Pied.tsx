// Pied de page : liens utiles, pages légales et mention de l'éditeur.
import Link from "next/link";

/** Pied de page commun à toutes les pages. */
export default function Pied() {
  return (
    <footer className="pied">
      <div className="conteneur colonnes">
        <div>
          <p><strong>recettio</strong> — Des idées qui ont du goût.</p>
          <p className="texte-doux-pied">Une cuisine plus locale, moins de gaspillage.</p>
        </div>
        <nav aria-label="Recettio">
          <ul>
            <li><Link href="/cuisiner">Cuisiner avec mes produits</Link></li>
            <li><Link href="/recettes">Toutes les recettes</Link></li>
            <li><Link href="/recettes?origine=Mayotte">Saveurs de Mayotte</Link></li>
            <li><Link href="/recettes/nouvelle">Publier une recette</Link></li>
          </ul>
        </nav>
        <nav aria-label="Informations légales">
          <ul>
            <li><Link href="/mentions-legales">Mentions légales</Link></li>
            <li><Link href="/confidentialite">Confidentialité</Link></li>
            <li><Link href="/cgu">Conditions d'utilisation</Link></li>
          </ul>
        </nav>
      </div>
      <div className="conteneur">
        <p><small>Recettio, un service TOUFATECH (Mayotte). Vérifiez toujours les étiquettes de vos produits en cas d'allergie.</small></p>
      </div>
    </footer>
  );
}
