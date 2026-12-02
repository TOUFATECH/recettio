// Page d'accueil : grille « bento » validée sur maquette — les trois portes d'entrée (photo, liste, envie),
// le panier du marché, les saveurs de Mayotte, les idées du jour et la liste de courses du membre.
import Image from "next/image";
import Link from "next/link";
import Icone from "@/components/Icone";
import CarteRecette from "@/components/CarteRecette";
import { altPour, metadataPour } from "@/lib/seo";
import { clientServeur } from "@/lib/supabase/serveur";
import { membreCourant } from "@/lib/session";
import type { Recette } from "@/types/base";
import styles from "./accueil.module.scss";

/** Titre, description et Open Graph de l'accueil (seo/mots-cles.json). */
export const metadata = metadataPour("/");

/** Choisit 3 recettes « du jour » : la sélection change chaque jour, la même pour tout le monde. */
function ideesDuJour(recettes: Recette[]): Recette[] {
  if (recettes.length <= 3) return recettes;
  const jour = Math.floor(Date.now() / 86_400_000);
  return [0, 1, 2].map((i) => recettes[(jour * 3 + i) % recettes.length]).filter((r): r is Recette => Boolean(r));
}

/** Page d'accueil. */
export default async function Accueil() {
  const supabase = await clientServeur();
  const membre = await membreCourant();
  const [{ data: recettes }, { data: mayotte }, courses] = await Promise.all([
    supabase.from("recettes").select("*").eq("publiee", true).not("image_url", "is", null).order("likes_count", { ascending: false }).limit(30),
    supabase.from("recettes").select("slug, titre, image_url").eq("publiee", true).eq("origine", "Mayotte").not("image_url", "is", null).limit(1),
    membre ? supabase.from("courses").select("id, nom, quantite, unite").eq("coche", false).order("ajoute_le", { ascending: false }).limit(3) : Promise.resolve({ data: null }),
  ]);
  const idees = ideesDuJour((recettes ?? []) as Recette[]);
  const plusMayotte = mayotte?.[0];

  return (
    <main className="conteneur">
      <div className={styles.bento}>
        <section className={`tuile accent ${styles.large} ${styles.hero}`} aria-labelledby="titre-accueil">
          <h1 id="titre-accueil">
            <span className={styles.motCle}>Recette avec ce que j'ai</span>
            Ton panier du marché devient <em>un vrai repas.</em>
          </h1>
          <p>Prends tes produits en photo, écris-les ou dis ce que tu veux préparer : Recettio te propose tous les plats possibles, d'ici et d'ailleurs, et la liste de ce qu'il te manque.</p>
          <div className={styles.entrees}>
            <div>
              <Link href="/cuisiner?mode=photo" className="bouton corail large"><Icone nom="photo" />Photo</Link>
              <small>Je prends en photo mes produits</small>
            </div>
            <div>
              <Link href="/cuisiner?mode=texte" className="bouton blanc large"><Icone nom="crayon" />J'écris mes produits</Link>
              <small>Je liste ce que j'ai à la maison</small>
            </div>
            <div>
              <Link href="/cuisiner?mode=envie" className="bouton mangue large"><Icone nom="etincelles" />Je veux faire…</Link>
              <small>Un plat précis, un gâteau sans œufs…</small>
            </div>
          </div>
        </section>

        <figure className={`tuile sans-marge ${styles.photo}`} style={{ margin: 0 }}>
          <Image src="/marque/recettio-panier-marche-mayotte.webp" alt={altPour("public/marque/recettio-panier-marche-mayotte.webp")} fill sizes="(min-width: 64em) 25vw, (min-width: 40em) 50vw, 100vw" priority />
          <figcaption className={styles.legende}><Icone nom="pin" taille={18} />Marché de Mamoudzou</figcaption>
        </figure>

        <section className={`tuile mangue ${styles.mayotte}`} aria-labelledby="titre-mayotte">
          <p className="surtitre">Terroir et inspiration</p>
          <h2 id="titre-mayotte">Saveurs de Mayotte</h2>
          <p>Des recettes aux parfums de l'océan Indien, à côté de celles du monde entier.</p>
          <Link href="/recettes?origine=Mayotte" className="bouton nuit petit">Explorer les recettes <Icone nom="fleche-droite" /></Link>
          {plusMayotte?.image_url && (
            <Link href={`/recettes/${plusMayotte.slug}`} className={styles.visuelRond} aria-label={plusMayotte.titre}>
              <Image src={plusMayotte.image_url} alt={`Photo du plat : ${plusMayotte.titre}`} fill sizes="(min-width: 64em) 25vw, 100vw" />
            </Link>
          )}
        </section>

        {idees.map((r, i) => (
          <div key={r.id} className={i === 0 ? styles.large : undefined}>
            <CarteRecette slug={r.slug} titre={r.titre} image_url={r.image_url} origine={r.origine} temps_min={r.temps_min} likes_count={r.likes_count} />
          </div>
        ))}

        <section className={`tuile nuit ${styles.liste}`} aria-labelledby="titre-liste">
          <h2 id="titre-liste" className="ligne"><Icone nom="panier" />Ta liste</h2>
          {membre ? (
            courses.data && courses.data.length > 0 ? (
              <>
                <ul>
                  {courses.data.map((c) => (
                    <li key={c.id}>{c.nom}{c.quantite ? ` · ${String(c.quantite).replace(".", ",")} ${c.unite}` : ""}</li>
                  ))}
                </ul>
                <Link href="/courses" className="bouton succes petit"><Icone nom="whatsapp" />Voir et partager</Link>
              </>
            ) : (
              <>
                <p>Ta liste est vide. Choisis une recette : les produits qui te manquent s'ajoutent ici.</p>
                <Link href="/cuisiner" className="bouton mangue petit">Trouver un plat</Link>
              </>
            )
          ) : (
            <>
              <p>Crée ton compte gratuit pour garder ta liste de courses, ton stock et tes recettes favorites.</p>
              <Link href="/inscription" className="bouton mangue petit">Créer mon compte</Link>
            </>
          )}
        </section>
      </div>

      <section className={styles.etapes} aria-labelledby="titre-etapes">
        <h2 id="titre-etapes">Que cuisiner avec mon frigo ? En trois gestes</h2>
        <ol>
          <li className="tuile"><span className={styles.numero}>1</span><h3>Montre tes produits</h3><p>Une photo du frigo, du placard ou du panier du marché, ou simplement une liste écrite.</p></li>
          <li className="tuile"><span className={styles.numero}>2</span><h3>Choisis ton plat</h3><p>Les recettes faisables tout de suite d'abord, puis celles où il manque un ou deux produits.</p></li>
          <li className="tuile"><span className={styles.numero}>3</span><h3>Cuisine ou fais les courses</h3><p>Mode pas-à-pas avec minuteurs, liste de courses partagée sur WhatsApp ou commandée.</p></li>
        </ol>
      </section>
    </main>
  );
}
