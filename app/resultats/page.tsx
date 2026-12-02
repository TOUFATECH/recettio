// Page « Plats possibles avec mes produits » : recettes faisables avec les produits donnés (du plus faisable au moins),
// recettes correspondant à l'envie, puis proposition de créer une recette avec l'IA.
import Link from "next/link";
import { z } from "zod";
import CarteRecette from "@/components/CarteRecette";
import Icone from "@/components/Icone";
import { comprendreEnvie, iaDisponible, type EnvieComprise } from "@/lib/ia";
import { estRegime, formaterDuree, LIBELLES_CATEGORIES, LIBELLES_REGIMES } from "@/lib/format";
import { metadataPour } from "@/lib/seo";
import { membreCourant } from "@/lib/session";
import { clientServeur } from "@/lib/supabase/serveur";
import type { Categorie, IngredientResolu, Recette, RecettePossible, Regime } from "@/types/base";
import GenererRecette from "./GenererRecette";
import styles from "./resultats.module.scss";

/** Titre et description de la page (non indexée : résultats personnels). */
export const metadata = metadataPour("/resultats");

/** Catégories acceptées dans l'adresse (?c=). */
const CATEGORIES = ["entree", "plat", "dessert", "petit-dejeuner", "accompagnement", "boisson"] as const satisfies readonly Categorie[];

/** Premier texte d'un paramètre d'adresse (une valeur répétée est réduite à la première). */
const texte = z.preprocess((v) => (Array.isArray(v) ? v[0] : v), z.string().optional());

/** Paramètres de la page : produits (≤ 40, ≤ 80 caractères chacun), envie, régimes, temps et catégorie. */
const SchemaParams = z.object({
  p: texte
    .transform((p) => [...new Set((p ?? "").split(",").map((n) => n.trim()).filter(Boolean))])
    .pipe(z.array(z.string().max(80)).max(40)),
  envie: texte.transform((e) => (e ?? "").trim()).pipe(z.string().max(300)),
  r: texte.transform((r) => [...new Set((r ?? "").split(",").map((x) => x.trim()).filter(estRegime))]),
  t: texte.transform((t) => (t ? Number(t) : null)).pipe(z.number().int().min(5).max(1440).nullable()),
  c: texte.transform((c) => c || null).pipe(z.enum(CATEGORIES).nullable()),
});

/** Paramètres validés de la page. */
type Params = z.infer<typeof SchemaParams>;

/** Adresse de /cuisiner pré-remplie avec les mêmes paramètres (lien « Modifier mes produits »). */
function adresseCuisiner(params: Params): string {
  const q = new URLSearchParams({ mode: params.p.length ? "texte" : params.envie ? "envie" : "photo" });
  if (params.p.length) q.set("p", params.p.join(","));
  if (params.envie) q.set("envie", params.envie);
  if (params.r.length) q.set("r", params.r.join(","));
  if (params.t) q.set("t", String(params.t));
  if (params.c) q.set("c", params.c);
  return `/cuisiner?${q.toString()}`;
}

/** Page des résultats. */
export default async function PageResultats({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const brut = await searchParams;
  const lu = SchemaParams.safeParse(brut);

  if (!lu.success) {
    return (
      <main className="conteneur">
        <h1>Plats possibles avec mes produits</h1>
        <p>Pour trouver des plats possibles avec mes produits, la liste doit compter 40 produits au plus, de 80 caractères maximum chacun.</p>
        <Link href="/cuisiner?mode=texte" className="bouton">
          <Icone nom="crayon" />Refaire ma liste
        </Link>
      </main>
    );
  }
  const params = lu.data;

  // Rien à chercher : invitation à dire ce qu'on a.
  if (params.p.length === 0 && !params.envie) {
    return (
      <main className="conteneur">
        <h1>Plats possibles avec mes produits</h1>
        <div className="tuile vide">
          <p>Pour voir les plats possibles avec mes produits, dis d'abord à Recettio ce que tu as dans ta cuisine.</p>
          <Link href="/cuisiner" className="bouton corail">
            <Icone nom="photo" />Photo, liste ou envie
          </Link>
        </div>
      </main>
    );
  }

  const supabase = await clientServeur();
  const membre = await membreCourant();
  const allergies = membre?.profil?.allergies ?? [];

  // 1. Rattachement des noms au catalogue d'ingrédients.
  let resolus: IngredientResolu[] = [];
  if (params.p.length) {
    const { data } = await supabase.rpc("resoudre_ingredients", { p_noms: params.p });
    resolus = (data ?? []) as IngredientResolu[];
  }
  const ids = [...new Set(resolus.map((r) => r.ingredient_id).filter((id): id is number => id !== null))];
  const nonReconnus = resolus.filter((r) => r.ingredient_id === null).map((r) => r.saisi);

  // 3 (préparé en parallèle). Compréhension de l'envie : IA si disponible, sinon le texte tel quel.
  const promesseEnvie: Promise<EnvieComprise | null> =
    params.envie && iaDisponible() ? comprendreEnvie(params.envie).catch(() => null) : Promise.resolve(null);

  // 2. Plats possibles avec ces ingrédients (allergies du membre exclues).
  let possibles: RecettePossible[] = [];
  let erreurRecherche = false;
  if (ids.length) {
    const { data, error } = await supabase.rpc("recettes_possibles", {
      p_ingredients: ids,
      p_regimes: params.r,
      p_temps_max: params.t,
      p_categorie: params.c,
      p_exclure: allergies,
      p_limite: 30,
    });
    erreurRecherche = Boolean(error);
    possibles = (data ?? []) as RecettePossible[];
  }
  const sansRienAcheter = possibles.filter((r) => r.manquants.length === 0).length;

  // 3. Recettes qui correspondent à l'envie.
  const comprise = await promesseEnvie;
  let pourEnvie: Recette[] = [];
  const regimesEnvie: Regime[] = [...new Set([...params.r, ...(comprise?.regimes ?? [])])];
  if (params.envie) {
    const { data } = await supabase.rpc("chercher_recettes", {
      p_texte: comprise?.recherche || params.envie,
      p_regimes: regimesEnvie,
      p_temps_max: params.t ?? comprise?.tempsMax ?? null,
      p_categorie: params.c ?? comprise?.categorie ?? null,
      p_origine: null,
      p_limite: 12,
      p_decalage: 0,
    });
    const dejaVues = new Set(possibles.map((r) => r.id));
    // chercher_recettes ne connaît pas les allergies : on retire ici les recettes qui en contiennent.
    pourEnvie = ((data ?? []) as Recette[]).filter((r) => !dejaVues.has(r.id) && !r.allergenes.some((a) => allergies.includes(a)));
  }

  const total = possibles.length;
  const filtres = [
    ...params.r.map((r) => LIBELLES_REGIMES[r]),
    ...(params.t ? [`${formaterDuree(params.t)} max`] : []),
    ...(params.c ? [LIBELLES_CATEGORIES[params.c]] : []),
  ];
  const modifier = adresseCuisiner(params);
  const suite = `/resultats?${new URLSearchParams(Object.entries(brut).flatMap(([k, v]) => (typeof v === "string" ? [[k, v]] : []))).toString()}`;
  const aucunResultat = total === 0 && pourEnvie.length === 0;

  return (
    <main className="conteneur">
      <header className={styles.entete}>
        <h1>{total > 1 ? `${total} plats possibles avec mes produits` : "Plats possibles avec mes produits"}</h1>
        <p className={styles.resume}>
          {params.p.length > 0 ? (
            <>
              « Quels sont les plats possibles avec mes produits ? » Réponse : <strong>{total} plat{total > 1 ? "s" : ""} possible{total > 1 ? "s" : ""}</strong>
              {" — "}
              <strong>{sansRienAcheter} sans rien acheter</strong>
              {total > sansRienAcheter ? ", les autres avec quelques produits en plus." : "."}
            </>
          ) : (
            <>Pas de liste cette fois : pour voir les plats possibles avec mes produits, ajoute-les. En attendant, voici les recettes pour ton envie.</>
          )}
        </p>
        <div className={styles.actions}>
          <Link href={modifier} className="bouton-secondaire bouton petit">
            <Icone nom="crayon" />Modifier mes produits
          </Link>
          {filtres.length > 0 && (
            <p className={styles.filtres}>
              <Icone nom="filtre" taille={18} />
              <span className="visuellement-cache">Filtres : </span>
              {filtres.join(" · ")}
            </p>
          )}
        </div>
      </header>

      {params.p.length > 0 && (
        <section className={`tuile ${styles.recap}`} aria-labelledby="titre-produits">
          <h2 id="titre-produits" className={styles.petitTitre}>Tes produits</h2>
          <ul className="puces">
            {resolus
              .filter((r) => r.ingredient_id !== null)
              .map((r) => (
                <li key={r.saisi} className={`badge ${styles.produit}`}>
                  <Icone nom="coche" />
                  {r.nom ?? r.saisi}
                </li>
              ))}
          </ul>
          {nonReconnus.length > 0 && (
            <p className={`texte-doux ${styles.nonReconnus}`}>
              <Icone nom="attention" taille={18} />
              <span>
                Pas encore dans notre catalogue, donc non pris en compte dans la recherche : <strong>{nonReconnus.join(", ")}</strong>.
                L'IA peut quand même les utiliser si tu crées une recette ci-dessous.
              </span>
            </p>
          )}
        </section>
      )}

      {erreurRecherche && <p className="message erreur" role="alert">La recherche n'a pas abouti. Recharge la page dans un instant.</p>}

      {total > 0 && (
        <section className={styles.section} aria-labelledby="titre-possibles">
          <h2 id="titre-possibles">Avec ce que tu as</h2>
          <div className="rangee">
            {possibles.map((r, i) => (
              <CarteRecette
                key={r.id}
                slug={r.slug}
                titre={r.titre}
                image_url={r.image_url}
                origine={r.origine}
                temps_min={r.temps_min}
                likes_count={r.likes_count}
                manquants={r.manquants}
                prioritaire={i === 0}
              />
            ))}
          </div>
        </section>
      )}

      {params.envie && (
        <section className={styles.section} aria-labelledby="titre-envie">
          <h2 id="titre-envie">Pour ton envie « {params.envie} »</h2>
          {pourEnvie.length > 0 ? (
            <div className="rangee">
              {pourEnvie.map((r, i) => (
                <CarteRecette
                  key={r.id}
                  slug={r.slug}
                  titre={r.titre}
                  image_url={r.image_url}
                  origine={r.origine}
                  temps_min={r.temps_min}
                  likes_count={r.likes_count}
                  prive={!r.publiee}
                  prioritaire={total === 0 && i === 0}
                />
              ))}
            </div>
          ) : (
            <p className="texte-doux">Aucune recette du site ne correspond encore à cette envie : l'IA peut t'en créer une juste en dessous.</p>
          )}
        </section>
      )}

      {aucunResultat && params.p.length > 0 && (
        <section className={`tuile ${styles.conseils}`} aria-labelledby="titre-conseils">
          <h2 id="titre-conseils" className={styles.petitTitre}>Aucun plat trouvé pour l'instant</h2>
          <ul>
            <li>Ajoute un ou deux produits de base que tu as sûrement : oignon, riz, œuf, tomate…</li>
            {filtres.length > 0 && <li>Retire un filtre (régime, temps ou catégorie) : ils réduisent beaucoup le choix.</li>}
            {nonReconnus.length > 0 && <li>Écris autrement les produits non reconnus (« tomate » plutôt que « tomates cerises bio »).</li>}
            <li>
              Ou parcours <Link href="/recettes">toutes les recettes du monde et de Mayotte</Link>.
            </li>
          </ul>
        </section>
      )}

      {iaDisponible() && (
        <section className={`tuile mangue ${styles.ia}`} aria-labelledby="titre-ia">
          <p className="surtitre">Recette sur mesure</p>
          <h2 id="titre-ia">Aucune recette ne te plaît ? Crée-la avec l'IA</h2>
          <p>
            L'IA invente une recette avec tes produits{params.envie ? " et ton envie" : ""}, en respectant tes régimes
            {allergies.length ? " et tes allergies" : ""}. Elle reste privée, dans « Mes recettes ».
          </p>
          {membre ? (
            <GenererRecette
              produits={params.p}
              envie={params.envie}
              regimes={regimesEnvie}
              exclusions={comprise?.exclusions ?? []}
              portions={comprise?.portions ?? 4}
            />
          ) : (
            <Link href={`/connexion?suite=${encodeURIComponent(suite)}`} className="bouton nuit">
              <Icone nom="utilisateur" />Me connecter pour créer ma recette
            </Link>
          )}
        </section>
      )}
    </main>
  );
}
