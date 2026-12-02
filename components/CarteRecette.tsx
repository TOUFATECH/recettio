// Carte d'une recette (photo, titre, temps, origine, badge de compatibilité) : listes, résultats, favoris.
import Image from "next/image";
import Link from "next/link";
import Icone from "@/components/Icone";
import { formaterDuree } from "@/lib/format";

/** Données minimales pour afficher une carte ; manquants = ce qu'il manque au visiteur (résultats « avec ce que j'ai »). */
export type CarteRecetteProps = {
  slug: string;
  titre: string;
  image_url: string | null;
  origine: string;
  temps_min: number;
  likes_count?: number;
  manquants?: string[];
  prive?: boolean;
  /** Première carte visible de la page : l'image est chargée en priorité. */
  prioritaire?: boolean;
};

/** Carte cliquable vers la fiche de la recette. */
export default function CarteRecette({ slug, titre, image_url, origine, temps_min, likes_count, manquants, prive, prioritaire }: CarteRecetteProps) {
  return (
    <Link href={`/recettes/${slug}`} className="carte-recette">
      <div className="visuel">
        {image_url ? (
          <Image src={image_url} alt={`Photo du plat : ${titre}`} fill sizes="(min-width: 64em) 30vw, (min-width: 40em) 45vw, 100vw" priority={prioritaire} />
        ) : (
          <div className="sans-photo" aria-hidden="true">
            <Icone nom="toque" />
            <span>{titre}</span>
          </div>
        )}
      </div>
      <div className="corps">
        {manquants !== undefined &&
          (manquants.length === 0 ? (
            <span className="badge"><Icone nom="feuille" />100 % avec tes produits</span>
          ) : (
            <span className="badge attention">
              <Icone nom="panier" />Il manque {manquants.length} produit{manquants.length > 1 ? "s" : ""}
            </span>
          ))}
        <h3>{titre}</h3>
        <p className="meta">
          <span className="ligne"><Icone nom="horloge" taille={16} />{formaterDuree(temps_min)}</span>
          {origine && <span className="ligne"><Icone nom="pin" taille={16} />{origine}</span>}
          {likes_count !== undefined && likes_count > 0 && <span className="ligne"><Icone nom="coeur" taille={16} />{likes_count}</span>}
          {prive && <span className="badge neutre">Privée</span>}
        </p>
        {manquants && manquants.length > 0 && <p className="texte-doux manque">À acheter : {manquants.join(", ")}</p>}
      </div>
    </Link>
  );
}
