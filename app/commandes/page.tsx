// Page « Mes commandes de courses » : historique des commandes du membre avec leur statut.
import Link from "next/link";
import Icone from "@/components/Icone";
import { metadataPour } from "@/lib/seo";
import { exigerMembre } from "@/lib/session";
import { clientServeur } from "@/lib/supabase/serveur";
import { formaterDate, LIBELLES_STATUTS } from "@/lib/format";
import type { Commande } from "@/types/base";
import styles from "./commandes.module.scss";

/** Titre et description de la page (non indexée, seo/mots-cles.json). */
export const metadata = metadataPour("/commandes");

/** Commande lue avec le nombre de ses lignes (agrégat PostgREST « commande_lignes(count) »). */
type CommandeResumee = Pick<Commande, "id" | "numero" | "statut" | "mode" | "cree_le"> & { commande_lignes: { count: number }[] };

/** Page de l'historique des commandes (réservée aux membres connectés). */
export default async function PageCommandes() {
  await exigerMembre("/commandes");
  const supabase = await clientServeur();
  const { data, error } = await supabase
    .from("commandes")
    .select("id, numero, statut, mode, cree_le, commande_lignes(count)")
    .order("cree_le", { ascending: false })
    .limit(100);
  const commandes = (data ?? []) as unknown as CommandeResumee[];

  return (
    <main className={`conteneur ${styles.page}`}>
      <header className="entre">
        <div>
          <h1>Mes commandes de courses</h1>
          <p>Retrouve ici mes commandes de courses envoyées depuis Recettio et suis leur avancement.</p>
        </div>
        <Link href="/commandes/nouvelle" className="bouton corail"><Icone nom="plus" />Nouvelle commande</Link>
      </header>

      {error && <p className="message erreur" role="alert">Tes commandes n'ont pas pu être chargées. Recharge la page dans un instant.</p>}

      {commandes.length === 0 ? (
        <div className="tuile vide">
          <Icone nom="camion" taille={40} />
          <p>Tu n'as pas encore passé de commande. Remplis ta liste de courses, puis appuie sur « Commander ».</p>
          <Link href="/courses" className="bouton">Voir ma liste de courses</Link>
        </div>
      ) : (
        <ul className={styles.historique}>
          {commandes.map((c) => {
            const articles = c.commande_lignes[0]?.count ?? 0;
            return (
              <li key={c.id}>
                <Link href={`/commandes/${c.id}`} className="tuile">
                  <span className={styles.numero}>Commande n° {c.numero}</span>
                  <span className={c.statut === "annulee" ? "badge neutre" : c.statut === "envoyee" ? "badge attention" : "badge"}>
                    {LIBELLES_STATUTS[c.statut]}
                  </span>
                  <span className="texte-doux">
                    {formaterDate(c.cree_le)} · {c.mode === "livraison" ? "Livraison" : "Retrait en magasin"} · {articles} article{articles > 1 ? "s" : ""}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}
