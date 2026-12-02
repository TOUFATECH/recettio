// Catalogue « Recettes du monde et de Mayotte » : recherche texte, filtres (origine, catégorie, régimes, temps)
// et pagination, par la fonction SQL chercher_recettes. Formulaire GET : chaque recherche a sa propre adresse.
import Link from "next/link";
import { z } from "zod";
import CarteRecette from "@/components/CarteRecette";
import Icone from "@/components/Icone";
import { LIBELLES_CATEGORIES, LIBELLES_REGIMES, REGIMES, estRegime } from "@/lib/format";
import { metadataPour } from "@/lib/seo";
import { clientServeur } from "@/lib/supabase/serveur";
import type { Categorie, Recette, Regime } from "@/types/base";
import styles from "./recettes.module.scss";

/** Titre, description et Open Graph du catalogue (seo/mots-cles.json). */
export const metadata = metadataPour("/recettes");

/** Nombre de recettes par page. */
const PAR_PAGE = 24;

/** Durées proposées dans le filtre « temps maximum » (minutes). */
const TEMPS = [15, 30, 45, 60, 90];

/** Catégories, dans l'ordre d'affichage du filtre. */
const CATEGORIES = Object.keys(LIBELLES_CATEGORIES) as Categorie[];

/** Paramètres d'adresse bruts fournis par Next.js. */
type Parametres = Record<string, string | string[] | undefined>;

/** Première valeur d'un paramètre répété (?q=a&q=b → « a »). */
const premier = (v: unknown): unknown => (Array.isArray(v) ? v[0] : v);

/** Filtres de recherche validés ; une valeur invalide est ignorée plutôt que de casser la page. */
const SchemaFiltres = z.object({
  q: z.preprocess(premier, z.string().trim().max(80)).catch(""),
  origine: z.preprocess(premier, z.string().trim().max(60)).catch(""),
  c: z.preprocess(premier, z.enum(CATEGORIES as [Categorie, ...Categorie[]]).optional()).catch(undefined),
  r: z
    .preprocess((v) => (v === undefined ? [] : Array.isArray(v) ? v : [v]), z.array(z.string()))
    .transform((liste) => [...new Set(liste.filter(estRegime))] as Regime[])
    .catch([]),
  t: z.preprocess(premier, z.coerce.number().int().min(5).max(1440).optional()).catch(undefined),
  page: z.preprocess(premier, z.coerce.number().int().min(1).max(200)).catch(1),
});

/** Filtres lus dans l'adresse. */
type Filtres = z.infer<typeof SchemaFiltres>;

/** Adresse du catalogue pour une page donnée, en gardant les filtres choisis. */
function adressePage(f: Filtres, page: number): string {
  const p = new URLSearchParams();
  if (f.q) p.set("q", f.q);
  if (f.origine) p.set("origine", f.origine);
  if (f.c) p.set("c", f.c);
  for (const r of f.r) p.append("r", r);
  if (f.t) p.set("t", String(f.t));
  if (page > 1) p.set("page", String(page));
  const texte = p.toString();
  return texte ? `/recettes?${texte}` : "/recettes";
}

/** Page du catalogue de recettes. */
export default async function PageRecettes({ searchParams }: { searchParams: Promise<Parametres> }) {
  const f = SchemaFiltres.parse(await searchParams);
  const supabase = await clientServeur();

  const [{ data: resultats, error }, { data: lignesOrigines }] = await Promise.all([
    // Une recette de plus que la page : sert seulement à savoir s'il existe une page suivante.
    supabase.rpc("chercher_recettes", {
      p_texte: f.q,
      p_regimes: f.r,
      p_temps_max: f.t ?? null,
      p_categorie: f.c ?? null,
      p_origine: f.origine || null,
      p_limite: PAR_PAGE + 1,
      p_decalage: (f.page - 1) * PAR_PAGE,
    }),
    supabase.from("recettes").select("origine").eq("publiee", true).neq("origine", "").limit(2000),
  ]);

  const recettes = ((resultats ?? []) as Recette[]).slice(0, PAR_PAGE);
  const suivante = (resultats ?? []).length > PAR_PAGE;
  // Origines distinctes, triées à la française (« Amérique latine » avant « Chine »).
  const origines = [...new Set(((lignesOrigines ?? []) as { origine: string }[]).map((o) => o.origine.trim()).filter(Boolean))].sort((a, b) =>
    a.localeCompare(b, "fr"),
  );
  if (f.origine && !origines.includes(f.origine)) origines.push(f.origine);
  const filtresActifs = Boolean(f.q || f.origine || f.c || f.r.length || f.t);

  return (
    <main className="conteneur">
      <header className={styles.entete}>
        <div>
          <h1>Recettes du monde et de Mayotte</h1>
          <p className={styles.intro}>
            Toutes les recettes du monde et de Mayotte partagées sur Recettio : cherche un plat, un ingrédient ou un pays,
            puis filtre selon ton régime et ton temps.
          </p>
        </div>
        <Link href="/recettes/nouvelle" className="bouton mangue"><Icone nom="plus" />Publier une recette</Link>
      </header>

      <form method="get" action="/recettes" className={`tuile ${styles.filtres}`} role="search" aria-label="Chercher une recette">
        <label className={`champ ${styles.recherche}`}>
          Plat, ingrédient ou pays
          <input type="search" name="q" defaultValue={f.q} maxLength={80} placeholder="Ex. poisson coco, mataba, curry…" />
        </label>
        <label className="champ">
          Origine
          <select name="origine" defaultValue={f.origine}>
            <option value="">Toutes les origines</option>
            {origines.map((o) => (
              <option key={o} value={o}>{o}</option>
            ))}
          </select>
        </label>
        <label className="champ">
          Catégorie
          <select name="c" defaultValue={f.c ?? ""}>
            <option value="">Toutes</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>{LIBELLES_CATEGORIES[c]}</option>
            ))}
          </select>
        </label>
        <label className="champ">
          Temps maximum
          <select name="t" defaultValue={f.t ? String(f.t) : ""}>
            <option value="">Peu importe</option>
            {TEMPS.map((t) => (
              <option key={t} value={t}>{t} min</option>
            ))}
          </select>
        </label>
        <fieldset className={styles.regimes}>
          <legend>Régimes</legend>
          <div className="puces">
            {REGIMES.map((r) => (
              <label key={r} className={`puce ${styles.puceCase}`}>
                <input type="checkbox" name="r" value={r} defaultChecked={f.r.includes(r)} />
                {LIBELLES_REGIMES[r]}
              </label>
            ))}
          </div>
        </fieldset>
        <div className={styles.boutons}>
          <button type="submit" className="bouton"><Icone nom="recherche" />Chercher</button>
          {filtresActifs && <Link href="/recettes" className="bouton bouton-secondaire">Effacer les filtres</Link>}
        </div>
      </form>

      <section aria-labelledby="titre-resultats" className={styles.resultats}>
        <h2 id="titre-resultats" className="visuellement-cache">Résultats</h2>
        <p className="texte-doux" aria-live="polite">
          {error
            ? "La recherche n'a pas pu aboutir. Réessaie dans un instant."
            : recettes.length === 0
              ? ""
              : `Page ${f.page} : ${recettes.length} recette${recettes.length > 1 ? "s" : ""}${filtresActifs ? " correspondant à ta recherche" : ""}.`}
        </p>

        {!error && recettes.length === 0 ? (
          <div className="vide tuile">
            <Icone nom="toque" taille={40} />
            <p>Aucune recette ne correspond {filtresActifs ? "à ces filtres" : "pour le moment"}.</p>
            <p className="ligne centre">
              {filtresActifs && <Link href="/recettes" className="bouton bouton-secondaire">Voir toutes les recettes</Link>}
              <Link href="/recettes/nouvelle" className="bouton mangue">Publier la mienne</Link>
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

        {(f.page > 1 || suivante) && (
          <nav className={styles.pagination} aria-label="Pages de résultats">
            {f.page > 1 ? (
              <Link href={adressePage(f, f.page - 1)} className="bouton bouton-secondaire" rel="prev"><Icone nom="retour" />Précédent</Link>
            ) : <span />}
            <span className="texte-doux">Page {f.page}</span>
            {suivante ? (
              <Link href={adressePage(f, f.page + 1)} className="bouton bouton-secondaire" rel="next">Suivant<Icone nom="fleche-droite" /></Link>
            ) : <span />}
          </nav>
        )}
      </section>
    </main>
  );
}
