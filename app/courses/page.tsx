// Page « Ma liste de courses » : produits à acheter (souvent ajoutés depuis une recette), partage WhatsApp,
// copie, rangement dans le stock et commande.
import { metadataPour } from "@/lib/seo";
import { exigerMembre } from "@/lib/session";
import { clientServeur } from "@/lib/supabase/serveur";
import ListeCourses, { type LigneCoursesAffichee } from "@/components/compte/ListeCourses";
import styles from "./courses.module.scss";

/** Titre et description de la page (non indexée, seo/mots-cles.json). */
export const metadata = metadataPour("/courses");

/** Ligne lue en base avec la recette d'origine jointe (relation courses.recette_id → recettes). */
type LigneLue = Omit<LigneCoursesAffichee, "recette"> & { recettes: { slug: string; titre: string } | null };

/** Page de la liste de courses (réservée aux membres connectés). */
export default async function PageCourses() {
  await exigerMembre("/courses");
  const supabase = await clientServeur();
  const { data, error } = await supabase
    .from("courses")
    .select("id, nom, quantite, unite, coche, recettes(slug, titre)")
    .order("ajoute_le", { ascending: true })
    .limit(300);
  const lignes: LigneCoursesAffichee[] = ((data ?? []) as unknown as LigneLue[]).map(({ recettes, ...l }) => ({
    ...l,
    quantite: l.quantite === null ? null : Number(l.quantite),
    recette: recettes,
  }));

  return (
    <main className={`conteneur ${styles.page}`}>
      <header>
        <h1>Ma liste de courses</h1>
        <p>
          Ta liste de courses se remplit quand tu choisis une recette. Coche au fur et à mesure, partage-la sur WhatsApp ou
          commande-la, puis range tes achats dans ton stock.
        </p>
      </header>
      {error && <p className="message erreur" role="alert">Ta liste n'a pas pu être chargée. Recharge la page dans un instant.</p>}
      <ListeCourses lignes={lignes} />
    </main>
  );
}
