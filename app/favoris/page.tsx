// Page « Mes recettes favorites » : le carnet personnel du membre (recettes marquées d'un signet).
import Link from "next/link";
import CarteRecette from "@/components/CarteRecette";
import Icone from "@/components/Icone";
import { metadataPour } from "@/lib/seo";
import { exigerMembre } from "@/lib/session";
import { clientServeur } from "@/lib/supabase/serveur";
import type { Recette } from "@/types/base";
import styles from "./favoris.module.scss";

/** Titre et description de la page (personnelle, non indexée). */
export const metadata = metadataPour("/favoris");

/** Recette jointe à un favori (colonnes utiles à la carte). */
type RecetteFavorite = Pick<Recette, "id" | "slug" | "titre" | "image_url" | "origine" | "temps_min" | "likes_count" | "publiee">;
/** Ligne de favoris avec sa recette (objet à l'exécution ; tableau pour les types sans schéma généré). */
type LigneFavori = { cree_le: string; recettes: RecetteFavorite | RecetteFavorite[] | null };

/** Page des favoris du membre. */
export default async function PageFavoris() {
  await exigerMembre("/favoris");
  const supabase = await clientServeur();
  const { data, error } = await supabase
    .from("favoris")
    .select("cree_le, recettes(id, slug, titre, image_url, origine, temps_min, likes_count, publiee)")
    .order("cree_le", { ascending: false });
  // Une recette redevenue privée par son auteur n'est plus visible (RLS) : elle disparaît de la liste.
  const recettes = ((data ?? []) as LigneFavori[])
    .map((f) => (Array.isArray(f.recettes) ? f.recettes[0] : f.recettes))
    .filter((r): r is RecetteFavorite => Boolean(r));

  return (
    <main className="conteneur">
      <h1>Mes recettes favorites</h1>
      <p className={styles.intro}>
        Mes recettes favorites, toujours sous la main : touche le signet d'une recette pour l'ajouter à ce carnet.
      </p>

      {error && <p className="message erreur" role="alert">Tes favoris n'ont pas pu être chargés. Réessaie dans un instant.</p>}

      {!error && recettes.length === 0 ? (
        <div className={`tuile vide ${styles.vide}`}>
          <Icone nom="signet" taille={40} />
          <p>Ton carnet est encore vide. Parcours les saveurs du monde et de Mayotte, et garde celles qui te font envie.</p>
          <p className="ligne centre">
            <Link href="/recettes" className="bouton"><Icone nom="globe" />Explorer les recettes</Link>
            <Link href="/cuisiner" className="bouton mangue"><Icone nom="toque" />Cuisiner avec ce que j'ai</Link>
          </p>
        </div>
      ) : (
        <ul className={`rangee ${styles.grille}`}>
          {recettes.map((r, i) => (
            <li key={r.id}>
              <CarteRecette
                slug={r.slug}
                titre={r.titre}
                image_url={r.image_url}
                origine={r.origine}
                temps_min={r.temps_min}
                likes_count={r.likes_count}
                prive={!r.publiee}
                prioritaire={i < 3}
              />
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
