// Page de suivi d'une commande : produits, informations de retrait ou livraison, frise des statuts
// et annulation tant que le magasin ne l'a pas acceptée. 404 si la commande n'existe pas (ou n'est pas au membre).
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import Icone from "@/components/Icone";
import { exigerMembre } from "@/lib/session";
import { clientServeur } from "@/lib/supabase/serveur";
import { formaterDate, formaterQuantite, LIBELLES_STATUTS } from "@/lib/format";
import type { Commande, LigneCommande } from "@/types/base";
import BoutonAnnulerCommande from "@/components/compte/BoutonAnnulerCommande";
import { ETAPES_SUIVI } from "@/components/compte/commandes";
import styles from "../commandes.module.scss";

/** Page personnelle : jamais indexée. */
export const metadata: Metadata = {
  title: "Suivi de ma commande | Recettio",
  robots: { index: false, follow: false },
};

/** Commande lue avec ses lignes. */
type CommandeDetaillee = Commande & { commande_lignes: LigneCommande[] };

/** Page de détail d'une commande (réservée à son auteur grâce à la RLS). */
export default async function PageCommande({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const lu = z.uuid().safeParse(id);
  if (!lu.success) notFound();
  await exigerMembre(`/commandes/${lu.data}`);

  const supabase = await clientServeur();
  const { data } = await supabase
    .from("commandes")
    .select("*, commande_lignes(*)")
    .eq("id", lu.data)
    .order("id", { referencedTable: "commande_lignes", ascending: true })
    .maybeSingle();
  if (!data) notFound();
  const commande = data as unknown as CommandeDetaillee;
  const annulee = commande.statut === "annulee";
  const rangActuel = ETAPES_SUIVI.indexOf(commande.statut);

  return (
    <main className={`conteneur ${styles.page}`}>
      <p>
        <Link href="/commandes" className={styles.retour}><Icone nom="retour" />Mes commandes</Link>
      </p>
      <header className="entre">
        <h1>Commande n° {commande.numero}</h1>
        <span className={annulee ? "badge neutre" : commande.statut === "envoyee" ? "badge attention" : "badge"}>{LIBELLES_STATUTS[commande.statut]}</span>
      </header>
      <p>Envoyée le {formaterDate(commande.cree_le)}.</p>

      <section className="tuile" aria-labelledby="titre-suivi">
        <h2 id="titre-suivi">Suivi</h2>
        {annulee ? (
          <p className="message erreur">Cette commande a été annulée.</p>
        ) : (
          <ol className={styles.frise}>
            {ETAPES_SUIVI.map((etape, i) => (
              <li
                key={etape}
                className={i < rangActuel ? styles.faite : i === rangActuel ? styles.actuelle : undefined}
                aria-current={i === rangActuel ? "step" : undefined}
              >
                <span className={styles.pastille} aria-hidden="true">{i <= rangActuel ? <Icone nom="coche" taille={18} /> : i + 1}</span>
                <span>{LIBELLES_STATUTS[etape]}</span>
                {i < rangActuel && <span className="visuellement-cache"> (étape terminée)</span>}
              </li>
            ))}
          </ol>
        )}
        {commande.statut === "envoyee" && (
          <>
            <p className="texte-doux">Service en test : l'équipe Recettio te rappelle pour confirmer ta commande.</p>
            <BoutonAnnulerCommande id={commande.id} />
          </>
        )}
      </section>

      <div className={styles.details}>
        <section className="tuile" aria-labelledby="titre-produits-commande">
          <h2 id="titre-produits-commande">Produits ({commande.commande_lignes.length})</h2>
          <ul className={styles.produitsCommande}>
            {commande.commande_lignes.map((l) => (
              <li key={l.id}>
                <span>{l.nom}</span>
                <span className="texte-doux">{l.quantite === null ? l.unite : formaterQuantite(Number(l.quantite), l.unite)}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="tuile" aria-labelledby="titre-infos-commande">
          <h2 id="titre-infos-commande">{commande.mode === "livraison" ? "Livraison" : "Retrait en magasin"}</h2>
          <dl className={styles.infos}>
            {commande.magasin && (<><dt>Magasin souhaité</dt><dd>{commande.magasin}</dd></>)}
            {commande.mode === "livraison" && (<><dt>Adresse</dt><dd>{commande.adresse}</dd></>)}
            <dt>Créneau</dt><dd>{commande.creneau || "Non précisé"}</dd>
            <dt>Téléphone</dt><dd>{commande.telephone}</dd>
            {commande.note && (<><dt>Note</dt><dd>{commande.note}</dd></>)}
          </dl>
        </section>
      </div>
    </main>
  );
}
