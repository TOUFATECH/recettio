// En-tête du site : logo, navigation principale (ordinateur), bascule de thème et accès au compte.
import Link from "next/link";
import Icone from "@/components/Icone";
import LienNav from "@/components/LienNav";

/** Propriétés : pseudo du membre connecté (null = visiteur). */
type EnteteProps = { pseudo: string | null };

/** En-tête collant en haut de page, sur toutes les pages. */
export default function Entete({ pseudo }: EnteteProps) {
  return (
    <header className="entete">
      <div className="conteneur">
        <Link href="/" className="logo" aria-label="Recettio, retour à l'accueil">
          <img src="/marque/recettio-logo-fleur.svg" alt="" width={34} height={34} />
          <span>recettio</span>
        </Link>

        <nav className="nav" aria-label="Navigation principale">
          <LienNav href="/cuisiner"><Icone nom="toque" taille={20} />Cuisiner</LienNav>
          <LienNav href="/recettes"><Icone nom="globe" taille={20} />Saveurs du monde</LienNav>
          <LienNav href="/stock"><Icone nom="boite" taille={20} />Mon stock</LienNav>
          <LienNav href="/courses"><Icone nom="panier" taille={20} />Courses</LienNav>
        </nav>

        <div className="entete-actions">
          <button type="button" className="bouton-theme" data-theme-toggle aria-pressed="false" suppressHydrationWarning>
            <span className="si-clair" aria-hidden="true">☾</span>
            <span className="si-sombre" aria-hidden="true">☀</span>
            <span className="visuellement-cache">Basculer le thème clair ou sombre</span>
          </button>
          {pseudo ? (
            <Link href="/compte" className="bouton petit blanc" aria-label={`Mon compte (${pseudo})`}>
              <Icone nom="utilisateur" /> <span className="pseudo-entete">{pseudo}</span>
            </Link>
          ) : (
            <Link href="/connexion" className="bouton petit">
              Se connecter
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
