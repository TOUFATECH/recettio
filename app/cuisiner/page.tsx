// Page « Que cuisiner avec mon frigo ? » : trois façons de dire ce qu'on a (photo, liste, envie) puis les filtres.
// Le serveur prépare le catalogue d'ingrédients (suggestions), le stock du membre et les valeurs pré-remplies.
import { z } from "zod";
import { metadataPour } from "@/lib/seo";
import { membreCourant } from "@/lib/session";
import { clientServeur } from "@/lib/supabase/serveur";
import { estRegime } from "@/lib/format";
import type { Categorie, Regime } from "@/types/base";
import Cuisiner, { type Mode } from "./Cuisiner";
import styles from "./cuisiner.module.scss";

/** Titre, description et Open Graph de la page (seo/mots-cles.json). */
export const metadata = metadataPour("/cuisiner");

/** Catégories acceptées dans l'adresse (?c=). */
const CATEGORIES = ["entree", "plat", "dessert", "petit-dejeuner", "accompagnement", "boisson"] as const satisfies readonly Categorie[];

/** Texte simple d'un paramètre d'adresse : une valeur répétée (?p=a&p=b) est réduite à la première. */
const texte = z.preprocess((v) => (Array.isArray(v) ? v[0] : v), z.string().optional());

/** Paramètres d'adresse acceptés ; toute valeur inattendue est ignorée plutôt que d'afficher une erreur. */
const SchemaParams = z.object({
  mode: texte.transform((m): Mode => (m === "texte" || m === "envie" ? m : "photo")),
  p: texte.transform((p) =>
    [...new Set((p ?? "").split(",").map((n) => n.trim()).filter((n) => n.length > 0 && n.length <= 80))].slice(0, 40),
  ),
  envie: texte.transform((e) => (e ?? "").trim().slice(0, 300)),
  r: texte.transform((r) => (r === undefined ? null : r.split(",").map((x) => x.trim()).filter(estRegime))),
  t: texte.transform((t) => {
    const n = Number(t);
    return Number.isInteger(n) && n >= 5 && n <= 1440 ? n : null;
  }),
  c: texte.transform((c) => (CATEGORIES as readonly string[]).includes(c ?? "") ? (c as Categorie) : null),
  vers: texte,
});

/** Page Cuisiner (Server Component) : lit les paramètres, le catalogue et le stock, puis affiche le formulaire. */
export default async function PageCuisiner({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = SchemaParams.parse(await searchParams);
  const membre = await membreCourant();
  const supabase = await clientServeur();

  const [{ data: catalogue }, stock] = await Promise.all([
    supabase.from("ingredients").select("nom").order("nom").limit(1000),
    membre ? supabase.from("stock").select("nom").order("ajoute_le", { ascending: false }).limit(100) : Promise.resolve({ data: null }),
  ]);
  const nomsCatalogue = [...new Set(((catalogue ?? []) as { nom: string }[]).map((i) => i.nom))];
  const nomsStock = stock.data ? [...new Set((stock.data as { nom: string }[]).map((s) => s.nom))] : null;

  // Régimes pré-cochés : ceux de l'adresse (retour depuis les résultats), sinon ceux du profil du membre.
  const regimes: Regime[] = params.r ?? (membre?.profil?.regimes ?? []).filter((r) => estRegime(r));

  return (
    <main className="conteneur">
      <header className={styles.entete}>
        <h1>Que cuisiner avec mon frigo ?</h1>
        <p className={styles.chapo}>
          Tu ouvres la porte et tu te demandes que cuisiner avec mon frigo ? Prends tes produits en photo, écris-les
          ou dis simplement ton envie : Recettio te montre les plats possibles, d'ici et d'ailleurs.
        </p>
      </header>
      <Cuisiner
        modeInitial={params.mode}
        produitsInitiaux={params.p}
        envieInitiale={params.envie}
        regimesInitiaux={regimes}
        tempsInitial={params.t}
        categorieInitiale={params.c}
        catalogue={nomsCatalogue}
        stock={nomsStock}
        versStock={params.vers === "stock" && membre !== null}
      />
    </main>
  );
}
