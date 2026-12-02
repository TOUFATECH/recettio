// Barre d'onglets fixée en bas de l'écran sur mobile, comme une application (cachée sur ordinateur).
import Icone from "@/components/Icone";
import LienNav from "@/components/LienNav";

/** Cinq onglets : Accueil, Recettes, Photo (mis en avant), Mon stock, Courses. */
export default function BarreOnglets() {
  return (
    <nav className="barre-onglets" aria-label="Navigation mobile">
      <LienNav href="/"><Icone nom="accueil" />Accueil</LienNav>
      <LienNav href="/recettes"><Icone nom="toque" />Recettes</LienNav>
      <LienNav href="/cuisiner" className="onglet-photo">
        <span className="pastille"><Icone nom="photo" /></span>Photo
      </LienNav>
      <LienNav href="/stock"><Icone nom="boite" />Mon stock</LienNav>
      <LienNav href="/courses"><Icone nom="panier" />Courses</LienNav>
    </nav>
  );
}
