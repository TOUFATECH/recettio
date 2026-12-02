// Page « Mes recettes » : les recettes écrites par le membre ou créées pour lui par l'IA,
// avec leur statut (publiée ou privée) et les liens pour les voir ou les modifier.
import Image from "next/image";
import Link from "next/link";
import Icone from "@/components/Icone";
import { formaterDate, formaterDuree } from "@/lib/format";
import { metadataPour } from "@/lib/seo";
import { exigerMembre } from "@/lib/session";
import { clientServeur } from "@/lib/supabase/serveur";
import type { Recette } from "@/types/base";
import styles from "./mes-recettes.module.scss";

/** Titre et description de la page (personnelle, non indexée). */
export const metadata = metadataPour("/mes-recettes");

/** Colonnes affichées dans la liste. */
type RecetteListee = Pick<Recette, "id" | "slug" | "titre" | "image_url" | "origine" | "temps_min" | "publiee" | "source" | "likes_count" | "modifie_le">;

/** Page des recettes du membre. */
export default async function PageMesRecettes() {
  const membre = await exigerMembre("/mes-recettes");
  const supabase = await clientServeur();
  const { data, error } = await supabase
    .from("recettes")
    .select("id, slug, titre, image_url, origine, temps_min, publiee, source, likes_count, modifie_le")
    .eq("auteur_id", membre.id)
    .order("modifie_le", { ascending: false });
  const recettes = (data ?? []) as RecetteListee[];

  return (
    <main className="conteneur">
      <header className={styles.entete}>
        <div>
          <h1>Mes recettes publiées et privées</h1>
          <p className="texte-doux">
            Retrouve ici mes recettes publiées, celles que tu gardes privées et celles que l'IA a créées pour toi.
          </p>
        </div>
        <Link href="/recettes/nouvelle" className="bouton mangue"><Icone nom="plus" />Publier une recette</Link>
      </header>

      {error && <p className="message erreur" role="alert">Tes recettes n'ont pas pu être chargées. Réessaie dans un instant.</p>}

      {!error && recettes.length === 0 ? (
        <div className={`tuile vide ${styles.vide}`}>
          <Icone nom="toque" taille={40} />
          <p>Tu n'as pas encore de recette. Partage un plat de chez toi : il pourrait régaler toute l'île !</p>
          <p className="ligne centre">
            <Link href="/recettes/nouvelle" className="bouton mangue">Publier ma première recette</Link>
            <Link href="/cuisiner?mode=envie" className="bouton bouton-secondaire"><Icone nom="etincelles" />Demander une idée à l'IA</Link>
          </p>
        </div>
      ) : (
        <ul className={styles.liste}>
          {recettes.map((r) => (
            <li key={r.id} className={`tuile ${styles.recette}`}>
              <div className={styles.vignette}>
                {r.image_url ? (
                  <Image src={r.image_url} alt={`Photo du plat : ${r.titre}`} fill sizes="6rem" />
                ) : (
                  <div className="sans-photo" aria-hidden="true"><Icone nom="toque" /></div>
                )}
              </div>
              <div className={styles.infos}>
                <h2>{r.titre}</h2>
                <p className={styles.badges}>
                  {r.publiee ? <span className="badge"><Icone nom="globe" />Publiée</span> : <span className="badge neutre">Privée</span>}
                  {r.source === "ia" && <span className="badge attention"><Icone nom="etincelles" />Créée par l'IA</span>}
                </p>
                <p className="texte-doux">
                  {formaterDuree(r.temps_min)}{r.origine ? ` · ${r.origine}` : ""} · {r.likes_count} j'aime · modifiée le {formaterDate(r.modifie_le)}
                </p>
              </div>
              <div className={styles.liens}>
                <Link href={`/recettes/${r.slug}`} className="bouton petit">Voir<span className="visuellement-cache"> « {r.titre} »</span></Link>
                <Link href={`/recettes/${r.slug}/modifier`} className="bouton petit bouton-secondaire">
                  <Icone nom="crayon" />Modifier<span className="visuellement-cache"> « {r.titre} »</span>
                </Link>
              </div>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
