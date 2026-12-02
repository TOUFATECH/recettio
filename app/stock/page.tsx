// Page « Mon stock » : le garde-manger du membre, trié par date de péremption, avec ajout, modification,
// suppression, ajout depuis une photo et recherche de plats avec ce qu'il a.
import Link from "next/link";
import Icone from "@/components/Icone";
import { metadataPour } from "@/lib/seo";
import { exigerMembre } from "@/lib/session";
import { clientServeur } from "@/lib/supabase/serveur";
import type { LigneStock } from "@/types/base";
import ListeStock from "@/components/compte/ListeStock";
import FormulaireAjoutStock from "@/components/compte/FormulaireAjoutStock";
import { aujourdhuiMayotte } from "@/components/compte/peremption";
import styles from "./stock.module.scss";

/** Titre et description de la page (non indexée, seo/mots-cles.json). */
export const metadata = metadataPour("/stock");

/** Page du stock (réservée aux membres connectés). */
export default async function PageStock() {
  await exigerMembre("/stock");
  const supabase = await clientServeur();
  const [{ data: lignes }, { data: catalogue }] = await Promise.all([
    supabase
      .from("stock")
      .select("*")
      .order("peremption", { ascending: true, nullsFirst: false })
      .order("nom", { ascending: true })
      .limit(500),
    // Noms du catalogue pour les suggestions du champ « Produit » (liste native du navigateur).
    supabase.from("ingredients").select("nom").order("nom").limit(1000),
  ]);
  const stock = (lignes ?? []) as LigneStock[];
  const suggestions = [...new Set(((catalogue ?? []) as { nom: string }[]).map((i) => i.nom))];

  return (
    <main className={`conteneur ${styles.page}`}>
      <header className={styles.entete}>
        <h1>Mon stock : gérer son garde-manger</h1>
        <p>
          Gérer son garde-manger, c'est moins de gaspillage : note ce que tu as à la maison, Recettio te signale ce qui périme
          bientôt et te propose des plats pour l'utiliser.
        </p>
      </header>

      <div className={styles.grille}>
        <div className={styles.principal}>
          <ListeStock lignes={stock} aujourdhui={aujourdhuiMayotte()} />
        </div>

        <aside className={styles.cote} aria-label="Ajouter au stock">
          <section className="tuile" aria-labelledby="titre-ajout-stock">
            <h2 id="titre-ajout-stock">Ajouter un produit</h2>
            <FormulaireAjoutStock suggestions={suggestions} />
          </section>
          <section className="tuile mangue" aria-labelledby="titre-photo-stock">
            <h2 id="titre-photo-stock">Plus rapide : une photo</h2>
            <p>Photographie ton placard ou ton panier : les produits reconnus s'ajoutent à ton stock.</p>
            <Link href="/cuisiner?mode=photo&vers=stock" className="bouton nuit">
              <Icone nom="photo" />Ajouter depuis une photo
            </Link>
          </section>
        </aside>
      </div>
    </main>
  );
}
