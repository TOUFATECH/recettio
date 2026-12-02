// Page « Commander ses courses » : la liste de courses (produits non cochés) devient une commande
// en retrait ou en livraison. Service en test : l'équipe Recettio rappelle pour confirmer.
import { metadataPour } from "@/lib/seo";
import { exigerMembre } from "@/lib/session";
import { clientServeur } from "@/lib/supabase/serveur";
import Icone from "@/components/Icone";
import FormulaireCommande, { type ProduitCommande } from "@/components/compte/FormulaireCommande";
import styles from "../commandes.module.scss";

/** Titre et description de la page (non indexée, seo/mots-cles.json). */
export const metadata = metadataPour("/commandes/nouvelle");

/** Page de nouvelle commande (réservée aux membres connectés). */
export default async function PageNouvelleCommande() {
  await exigerMembre("/commandes/nouvelle");
  const supabase = await clientServeur();
  const { data } = await supabase
    .from("courses")
    .select("nom, quantite, unite")
    .eq("coche", false)
    .order("ajoute_le", { ascending: true })
    .limit(100);
  const produits = ((data ?? []) as ProduitCommande[]).map((p) => ({ ...p, quantite: p.quantite === null ? null : Number(p.quantite) }));

  return (
    <main className={`conteneur ${styles.page}`}>
      <header>
        <h1>Commander ses courses</h1>
        <p>Commander ses courses avec Recettio : vérifie les produits de ta liste, choisis le retrait ou la livraison, et on s'occupe du reste.</p>
      </header>
      <p className={`tuile mangue ${styles.encadre}`}>
        <Icone nom="attention" />
        <span>
          <strong>Service de commande en test</strong> : ta commande est enregistrée et l'équipe Recettio te rappelle pour confirmer.
          Les magasins partenaires arrivent bientôt.
        </span>
      </p>
      <FormulaireCommande produits={produits} />
    </main>
  );
}
