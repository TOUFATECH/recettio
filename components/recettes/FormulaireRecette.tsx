"use client";

// Formulaire de création et de modification d'une recette par un membre : informations, photo (compressée
// dans le navigateur puis envoyée dans le dossier du membre du stockage Supabase), ingrédients et étapes
// dynamiques (ajout, suppression, réordonnancement au clavier), préparations à faire avant, publication.
// Régimes et allergènes ne sont pas saisis : la base les calcule à partir des ingrédients.
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, useTransition, type ChangeEvent, type FormEvent } from "react";
import Icone from "@/components/Icone";
import { creerRecette, modifierRecette, type DonneesRecette } from "@/app/recettes/actions";
import { compresserImage } from "@/lib/compresser-image";
import { LIBELLES_CATEGORIES, LIBELLES_DIFFICULTE, versSlug } from "@/lib/format";
import { clientNavigateur } from "@/lib/supabase/navigateur";
import type { Categorie, Difficulte, Etape } from "@/types/base";
import styles from "./FormulaireRecette.module.scss";

/** Recette existante à modifier (absente pour une création). */
export type RecetteAModifier = {
  id: string;
  slug: string;
  titre: string;
  description: string;
  origine: string;
  categorie: Categorie;
  temps_min: number;
  difficulte: Difficulte;
  portions: number;
  image_url: string | null;
  etapes: Etape[];
  a_preparer: string[];
  publiee: boolean;
  ingredients: { nom: string; quantite: number | null; unite: string; optionnel: boolean }[];
};

/** Propriétés : identifiant du membre (dossier de ses photos) et recette à modifier éventuelle. */
type FormulaireRecetteProps = { auteurId: string; recette?: RecetteAModifier };

/** Ligne d'ingrédient en cours de saisie ; « cle » reste stable quand les lignes changent d'ordre. */
type LigneIngredient = { cle: number; nom: string; quantite: string; unite: string; optionnel: boolean };
/** Étape en cours de saisie (minuteur en minutes, facultatif). */
type LigneEtape = { cle: number; texte: string; minuteur: string };
/** Préparation à faire avant (« Mariner le poisson 15 min »). */
type LignePreparation = { cle: number; texte: string };
/** Photo : adresse déjà en ligne (existante ou envoyée), fichier compressé à envoyer et aperçu local. */
type EtatPhoto = { url: string | null; fichier: File | null; apercu: string | null; info: string };

/** Origines proposées en suggestion (le champ reste libre). */
const ORIGINES = ["Mayotte", "Comores", "Madagascar", "La Réunion", "Maurice", "Inde", "Maghreb", "Afrique de l'Ouest", "France", "Liban", "Chine", "Japon", "Thaïlande", "Amérique latine", "Monde"];
/** Unités proposées en suggestion. */
const UNITES = ["g", "kg", "ml", "cl", "l", "c. à soupe", "c. à café", "pincée", "gousses", "morceau", "bouquet", "botte", "sachet", "tranches", "boîte", "verre"];
/** Formats acceptés par le bucket « recettes ». */
const FORMATS = ["image/webp", "image/jpeg", "image/png"];
/** Poids maximal d'une photo dans le bucket (3 Mo). */
const POIDS_MAX = 3 * 1024 * 1024;

/** Nombre lisible : 0.5 → « 0,5 ». */
const enTexte = (n: number | null): string => (n === null ? "" : String(n).replace(".", ","));
/** Poids lisible : 2 400 000 → « 2,3 Mo ». */
const poids = (octets: number): string =>
  octets >= 1024 * 1024 ? `${(octets / 1024 / 1024).toFixed(1).replace(".", ",")} Mo` : `${Math.round(octets / 1024)} Ko`;
/** Suffixe aléatoire du nom de fichier (8 caractères hexadécimaux). */
const aleatoire = (): string => Array.from(crypto.getRandomValues(new Uint8Array(4)), (o) => o.toString(16).padStart(2, "0")).join("");

/** Déplace l'élément i de « delta » cases (‑1 = monter, +1 = descendre). */
function deplacer<T>(liste: T[], i: number, delta: number): T[] {
  const j = i + delta;
  if (j < 0 || j >= liste.length) return liste;
  const copie = [...liste];
  const [element] = copie.splice(i, 1);
  if (element !== undefined) copie.splice(j, 0, element);
  return copie;
}

/** Formulaire « Publier une recette » / « Modifier ma recette ». */
export default function FormulaireRecette({ auteurId, recette }: FormulaireRecetteProps) {
  const id = useId();
  const router = useRouter();
  const [enCours, demarrer] = useTransition();
  const compteur = useRef(0);
  /** Nouvelle clé unique pour une ligne dynamique. */
  const cle = () => ++compteur.current;

  const [titre, setTitre] = useState(recette?.titre ?? "");
  const [description, setDescription] = useState(recette?.description ?? "");
  const [origine, setOrigine] = useState(recette?.origine ?? "");
  const [categorie, setCategorie] = useState<string>(recette?.categorie ?? "plat");
  const [temps, setTemps] = useState(recette ? String(recette.temps_min) : "30");
  const [difficulte, setDifficulte] = useState<string>(recette?.difficulte ?? "facile");
  const [portions, setPortions] = useState(recette ? String(recette.portions) : "4");
  const [publiee, setPubliee] = useState(recette?.publiee ?? true);
  const [ingredients, setIngredients] = useState<LigneIngredient[]>(() =>
    recette && recette.ingredients.length > 0
      ? recette.ingredients.map((i) => ({ cle: cle(), nom: i.nom, quantite: enTexte(i.quantite), unite: i.unite, optionnel: i.optionnel }))
      : [{ cle: cle(), nom: "", quantite: "", unite: "", optionnel: false }],
  );
  const [etapes, setEtapes] = useState<LigneEtape[]>(() =>
    recette && recette.etapes.length > 0
      ? recette.etapes.map((e) => ({ cle: cle(), texte: e.texte, minuteur: e.minuteur_s ? enTexte(Math.round((e.minuteur_s / 60) * 10) / 10) : "" }))
      : [{ cle: cle(), texte: "", minuteur: "" }],
  );
  const [preparations, setPreparations] = useState<LignePreparation[]>(() => (recette?.a_preparer ?? []).map((texte) => ({ cle: cle(), texte })));
  const [photo, setPhoto] = useState<EtatPhoto>({ url: recette?.image_url ?? null, fichier: null, apercu: null, info: "" });
  const [compression, setCompression] = useState(false);
  const [erreurs, setErreurs] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<{ ok: boolean; texte: string } | null>(null);
  const resume = useRef<HTMLParagraphElement>(null);
  const aFocaliser = useRef<string | null>(null);

  // Après un ajout, une suppression ou un déplacement : le focus va sur l'élément demandé (clavier).
  useEffect(() => {
    if (!aFocaliser.current) return;
    document.getElementById(aFocaliser.current)?.focus();
    aFocaliser.current = null;
  });

  // L'aperçu local de la photo est libéré quand il change ou quand on quitte la page.
  useEffect(() => {
    const apercu = photo.apercu;
    return () => {
      if (apercu) URL.revokeObjectURL(apercu);
    };
  }, [photo.apercu]);

  /** Attributs d'accessibilité d'un champ selon son erreur éventuelle. */
  const etatChamp = (nom: string) => ({
    "aria-invalid": erreurs[nom] ? true : undefined,
    "aria-describedby": erreurs[nom] ? `${id}-${nom}-erreur` : undefined,
  });
  /** Message d'erreur d'un champ (rien s'il est correct). */
  const erreurDe = (nom: string) =>
    erreurs[nom] ? <span id={`${id}-${nom}-erreur`} className={styles.erreur}>{erreurs[nom]}</span> : null;

  /** Compresse la photo choisie et prépare son aperçu (l'envoi se fait à l'enregistrement). */
  async function choisirPhoto(e: ChangeEvent<HTMLInputElement>) {
    const fichier = e.target.files?.[0];
    e.target.value = ""; // permet de rechoisir le même fichier
    if (!fichier) return;
    setCompression(true);
    setErreurs((x) => ({ ...x, image_url: "" }));
    try {
      const r = await compresserImage(fichier, { nom: "recettio-photo-recette", largeurMax: 1600, hauteurMax: 1600 });
      if (!FORMATS.includes(r.fichier.type)) throw new Error("Format non pris en charge : choisis une photo JPEG, PNG ou WebP.");
      if (r.fichier.size > POIDS_MAX) throw new Error("Photo trop lourde (3 Mo au plus) : choisis une image plus petite.");
      setPhoto({
        url: photo.url,
        fichier: r.fichier,
        apercu: URL.createObjectURL(r.fichier),
        info: r.compresse ? `Photo allégée : ${poids(r.avant)} → ${poids(r.apres)}.` : `Photo prête (${poids(r.apres)}).`,
      });
    } catch (erreur) {
      setErreurs((x) => ({ ...x, image_url: erreur instanceof Error ? erreur.message : "Cette photo n'a pas pu être lue." }));
    } finally {
      setCompression(false);
    }
  }

  /** Envoie la photo (si besoin) puis la recette ; affiche les erreurs champ par champ. */
  function enregistrer(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    demarrer(async () => {
      setErreurs({});
      setMessage(null);
      let imageUrl = photo.url;
      if (photo.fichier) {
        const extension = photo.fichier.type === "image/webp" ? "webp" : photo.fichier.type === "image/png" ? "png" : "jpg";
        const chemin = `${auteurId}/${versSlug(titre || "recette").slice(0, 60)}-${aleatoire()}.${extension}`;
        const stockage = clientNavigateur().storage.from("recettes");
        const { error } = await stockage.upload(chemin, photo.fichier, { contentType: photo.fichier.type, cacheControl: "31536000", upsert: false });
        if (error) {
          setErreurs({ image_url: "La photo n'a pas pu être envoyée. Réessaie, ou retire-la pour enregistrer sans photo." });
          setMessage({ ok: false, texte: "La photo n'a pas pu être envoyée." });
          resume.current?.focus();
          return;
        }
        imageUrl = stockage.getPublicUrl(chemin).data.publicUrl;
        // Photo en ligne : on ne la renverra pas si le formulaire doit être corrigé.
        setPhoto((p) => ({ ...p, url: imageUrl, fichier: null }));
      }

      const donnees: DonneesRecette = {
        titre,
        description,
        origine,
        categorie,
        temps_min: temps,
        difficulte,
        portions,
        image_url: imageUrl,
        ingredients: ingredients.map(({ nom, quantite, unite, optionnel }) => ({ nom, quantite, unite, optionnel })),
        etapes: etapes.map(({ texte, minuteur }) => ({ texte, minuteur_min: minuteur })),
        a_preparer: preparations.map((p) => p.texte.trim()).filter(Boolean),
        publiee,
      };
      const r = recette ? await modifierRecette(recette.id, donnees) : await creerRecette(donnees);
      if (!r.ok) {
        setErreurs(r.champs ?? {});
        setMessage({ ok: false, texte: r.erreur });
        resume.current?.focus();
        return;
      }
      setMessage({ ok: true, texte: r.message });
      router.push(`/recettes/${r.slug ?? recette?.slug ?? ""}`);
    });
  }

  /** Ajoute une ligne d'ingrédient et y place le focus. */
  function ajouterIngredient() {
    const nouvelle = { cle: cle(), nom: "", quantite: "", unite: "", optionnel: false };
    setIngredients((l) => [...l, nouvelle]);
    aFocaliser.current = `${id}-ing-${nouvelle.cle}-nom`;
  }
  /** Ajoute une étape et y place le focus. */
  function ajouterEtape() {
    const nouvelle = { cle: cle(), texte: "", minuteur: "" };
    setEtapes((l) => [...l, nouvelle]);
    aFocaliser.current = `${id}-etape-${nouvelle.cle}-texte`;
  }
  /** Ajoute une préparation à faire avant et y place le focus. */
  function ajouterPreparation() {
    const nouvelle = { cle: cle(), texte: "" };
    setPreparations((l) => [...l, nouvelle]);
    aFocaliser.current = `${id}-prep-${nouvelle.cle}`;
  }

  /** Déplace une ligne et garde le focus sur le bouton utilisé (ou son voisin s'il devient inactif). */
  function deplacerLigne<T extends { cle: number }>(maj: (f: (l: T[]) => T[]) => void, liste: T[], i: number, delta: number, prefixe: string) {
    const ligne = liste[i];
    if (!ligne) return;
    maj((l) => deplacer(l, i, delta));
    const j = i + delta;
    const bord = j === 0 || j === liste.length - 1;
    aFocaliser.current = `${id}-${prefixe}-${ligne.cle}-${bord ? (delta < 0 ? "bas" : "haut") : delta < 0 ? "haut" : "bas"}`;
  }

  const apercu = photo.apercu ?? photo.url;

  return (
    <form className={styles.formulaire} onSubmit={enregistrer} noValidate>
      <p
        ref={resume}
        tabIndex={-1}
        aria-live="polite"
        className={message ? `message ${message.ok ? "ok" : "erreur"}` : "visuellement-cache"}
      >
        {message?.texte}
      </p>

      <fieldset className={`tuile ${styles.bloc}`}>
        <legend>La recette</legend>
        <label className="champ">
          Titre
          <input value={titre} onChange={(e) => setTitre(e.target.value)} maxLength={120} autoComplete="off" {...etatChamp("titre")} />
          {erreurDe("titre")}
        </label>
        <label className="champ">
          Description <span className="aide">Quelques mots pour donner envie (600 caractères au plus).</span>
          <textarea value={description} onChange={(e) => setDescription(e.target.value)} maxLength={600} {...etatChamp("description")} />
          {erreurDe("description")}
        </label>
        <div className={styles.grille}>
          <label className="champ">
            Origine
            <input value={origine} onChange={(e) => setOrigine(e.target.value)} list={`${id}-origines`} maxLength={60} placeholder="Ex. Mayotte" {...etatChamp("origine")} />
            <datalist id={`${id}-origines`}>
              {ORIGINES.map((o) => <option key={o} value={o} />)}
            </datalist>
            {erreurDe("origine")}
          </label>
          <label className="champ">
            Catégorie
            <select value={categorie} onChange={(e) => setCategorie(e.target.value)} {...etatChamp("categorie")}>
              {(Object.keys(LIBELLES_CATEGORIES) as Categorie[]).map((c) => <option key={c} value={c}>{LIBELLES_CATEGORIES[c]}</option>)}
            </select>
            {erreurDe("categorie")}
          </label>
          <label className="champ">
            Temps total (minutes)
            <input value={temps} onChange={(e) => setTemps(e.target.value)} inputMode="numeric" {...etatChamp("temps_min")} />
            {erreurDe("temps_min")}
          </label>
          <label className="champ">
            Difficulté
            <select value={difficulte} onChange={(e) => setDifficulte(e.target.value)} {...etatChamp("difficulte")}>
              {(Object.keys(LIBELLES_DIFFICULTE) as Difficulte[]).map((d) => <option key={d} value={d}>{LIBELLES_DIFFICULTE[d]}</option>)}
            </select>
            {erreurDe("difficulte")}
          </label>
          <label className="champ">
            Nombre de personnes
            <input value={portions} onChange={(e) => setPortions(e.target.value)} inputMode="numeric" {...etatChamp("portions")} />
            {erreurDe("portions")}
          </label>
        </div>
      </fieldset>

      <fieldset className={`tuile ${styles.bloc}`}>
        <legend>Photo du plat</legend>
        <div className={styles.photo}>
          <div className={styles.apercu}>
            {apercu ? (
              <Image src={apercu} alt={`Aperçu de la photo : ${titre || "ta recette"}`} fill sizes="(min-width: 40em) 20rem, 100vw" />
            ) : (
              <div className="sans-photo" aria-hidden="true"><Icone nom="photo" /><span>Pas encore de photo</span></div>
            )}
          </div>
          <div className="pile">
            <label className={`bouton bouton-secondaire ${styles.choisir}`}>
              <Icone nom="photo" />{apercu ? "Changer la photo" : "Choisir une photo"}
              <input type="file" accept="image/*" className="visuellement-cache" onChange={choisirPhoto} {...etatChamp("image_url")} />
            </label>
            {apercu && (
              <button type="button" className="bouton petit bouton-secondaire" onClick={() => setPhoto({ url: null, fichier: null, apercu: null, info: "" })}>
                <Icone nom="croix" />Retirer la photo
              </button>
            )}
            <p className="aide texte-doux" aria-live="polite">{compression ? "Préparation de la photo…" : photo.info}</p>
            {erreurDe("image_url")}
          </div>
        </div>
      </fieldset>

      <fieldset className={`tuile ${styles.bloc}`}>
        <legend>Ingrédients</legend>
        <p className="texte-doux">
          Les régimes (végétarien, sans gluten…) et les allergènes sont calculés automatiquement à partir des ingrédients.
        </p>
        {erreurDe("ingredients")}
        <datalist id={`${id}-unites`}>
          {UNITES.map((u) => <option key={u} value={u} />)}
        </datalist>
        <ol className={styles.lignes}>
          {ingredients.map((ing, i) => {
            const base = `${id}-ing-${ing.cle}`;
            /** Met à jour un champ de cette ligne. */
            const maj = (champ: Partial<LigneIngredient>) => setIngredients((l) => l.map((x) => (x.cle === ing.cle ? { ...x, ...champ } : x)));
            return (
              <li key={ing.cle} className={styles.ligne}>
                <div className={styles.champsIngredient}>
                  <label className={`champ ${styles.nom}`}>
                    Ingrédient {i + 1}
                    <input id={`${base}-nom`} value={ing.nom} onChange={(e) => maj({ nom: e.target.value })} maxLength={80} placeholder="Ex. tomates" {...etatChamp(`ingredients.${i}.nom`)} />
                    {erreurDe(`ingredients.${i}.nom`)}
                  </label>
                  <label className={`champ ${styles.court}`}>
                    Quantité
                    <input value={ing.quantite} onChange={(e) => maj({ quantite: e.target.value })} inputMode="decimal" placeholder="Ex. 250" {...etatChamp(`ingredients.${i}.quantite`)} />
                    {erreurDe(`ingredients.${i}.quantite`)}
                  </label>
                  <label className={`champ ${styles.court}`}>
                    Unité
                    <input value={ing.unite} onChange={(e) => maj({ unite: e.target.value })} list={`${id}-unites`} maxLength={20} placeholder="Ex. g" {...etatChamp(`ingredients.${i}.unite`)} />
                    {erreurDe(`ingredients.${i}.unite`)}
                  </label>
                </div>
                <div className={styles.outilsLigne}>
                  <label className="case">
                    <input type="checkbox" checked={ing.optionnel} onChange={(e) => maj({ optionnel: e.target.checked })} />
                    Facultatif
                  </label>
                  <span className={styles.boutonsLigne}>
                    <button type="button" id={`${base}-haut`} className="bouton-icone" onClick={() => deplacerLigne(setIngredients, ingredients, i, -1, "ing")} disabled={i === 0} aria-label={`Monter l'ingrédient ${i + 1}`}>
                      <span aria-hidden="true">↑</span>
                    </button>
                    <button type="button" id={`${base}-bas`} className="bouton-icone" onClick={() => deplacerLigne(setIngredients, ingredients, i, 1, "ing")} disabled={i === ingredients.length - 1} aria-label={`Descendre l'ingrédient ${i + 1}`}>
                      <span aria-hidden="true">↓</span>
                    </button>
                    <button
                      type="button"
                      className="bouton-icone"
                      onClick={() => {
                        setIngredients((l) => l.filter((x) => x.cle !== ing.cle));
                        aFocaliser.current = `${id}-ajout-ing`;
                      }}
                      disabled={ingredients.length === 1}
                      aria-label={`Retirer l'ingrédient ${i + 1}${ing.nom ? ` (${ing.nom})` : ""}`}
                    >
                      <Icone nom="poubelle" />
                    </button>
                  </span>
                </div>
              </li>
            );
          })}
        </ol>
        <button type="button" id={`${id}-ajout-ing`} className="bouton petit bouton-secondaire" onClick={ajouterIngredient} disabled={ingredients.length >= 60}>
          <Icone nom="plus" />Ajouter un ingrédient
        </button>
      </fieldset>

      <fieldset className={`tuile ${styles.bloc}`}>
        <legend>À préparer avant</legend>
        <p className="texte-doux">Facultatif : ce qu'il faut faire à l'avance (mariner, faire tremper, cuire le riz la veille…).</p>
        {preparations.length > 0 && (
          <ul className={styles.lignes}>
            {preparations.map((p, i) => (
              <li key={p.cle} className={styles.ligneSimple}>
                <label className="champ">
                  <span className="visuellement-cache">Préparation {i + 1}</span>
                  <input
                    id={`${id}-prep-${p.cle}`}
                    value={p.texte}
                    onChange={(e) => setPreparations((l) => l.map((x) => (x.cle === p.cle ? { ...x, texte: e.target.value } : x)))}
                    maxLength={200}
                    placeholder="Ex. Mariner le poisson 15 min"
                    {...etatChamp(`a_preparer.${i}`)}
                  />
                  {erreurDe(`a_preparer.${i}`)}
                </label>
                <button
                  type="button"
                  className="bouton-icone"
                  onClick={() => {
                    setPreparations((l) => l.filter((x) => x.cle !== p.cle));
                    aFocaliser.current = `${id}-ajout-prep`;
                  }}
                  aria-label={`Retirer la préparation ${i + 1}`}
                >
                  <Icone nom="poubelle" />
                </button>
              </li>
            ))}
          </ul>
        )}
        <button type="button" id={`${id}-ajout-prep`} className="bouton petit bouton-secondaire" onClick={ajouterPreparation} disabled={preparations.length >= 10}>
          <Icone nom="plus" />Ajouter une préparation
        </button>
      </fieldset>

      <fieldset className={`tuile ${styles.bloc}`}>
        <legend>Étapes</legend>
        {erreurDe("etapes")}
        <ol className={styles.lignes}>
          {etapes.map((et, i) => {
            const base = `${id}-etape-${et.cle}`;
            /** Met à jour un champ de cette étape. */
            const maj = (champ: Partial<LigneEtape>) => setEtapes((l) => l.map((x) => (x.cle === et.cle ? { ...x, ...champ } : x)));
            return (
              <li key={et.cle} className={styles.ligne}>
                <label className="champ">
                  Étape {i + 1}
                  <textarea id={`${base}-texte`} value={et.texte} onChange={(e) => maj({ texte: e.target.value })} maxLength={1000} {...etatChamp(`etapes.${i}.texte`)} />
                  {erreurDe(`etapes.${i}.texte`)}
                </label>
                <div className={styles.outilsLigne}>
                  <label className={`champ ${styles.court}`}>
                    Minuteur (minutes, facultatif)
                    <input value={et.minuteur} onChange={(e) => maj({ minuteur: e.target.value })} inputMode="decimal" placeholder="Ex. 10" {...etatChamp(`etapes.${i}.minuteur_min`)} />
                    {erreurDe(`etapes.${i}.minuteur_min`)}
                  </label>
                  <span className={styles.boutonsLigne}>
                    <button type="button" id={`${base}-haut`} className="bouton-icone" onClick={() => deplacerLigne(setEtapes, etapes, i, -1, "etape")} disabled={i === 0} aria-label={`Monter l'étape ${i + 1}`}>
                      <span aria-hidden="true">↑</span>
                    </button>
                    <button type="button" id={`${base}-bas`} className="bouton-icone" onClick={() => deplacerLigne(setEtapes, etapes, i, 1, "etape")} disabled={i === etapes.length - 1} aria-label={`Descendre l'étape ${i + 1}`}>
                      <span aria-hidden="true">↓</span>
                    </button>
                    <button
                      type="button"
                      className="bouton-icone"
                      onClick={() => {
                        setEtapes((l) => l.filter((x) => x.cle !== et.cle));
                        aFocaliser.current = `${id}-ajout-etape`;
                      }}
                      disabled={etapes.length === 1}
                      aria-label={`Retirer l'étape ${i + 1}`}
                    >
                      <Icone nom="poubelle" />
                    </button>
                  </span>
                </div>
              </li>
            );
          })}
        </ol>
        <button type="button" id={`${id}-ajout-etape`} className="bouton petit bouton-secondaire" onClick={ajouterEtape} disabled={etapes.length >= 40}>
          <Icone nom="plus" />Ajouter une étape
        </button>
      </fieldset>

      <div className={styles.fin}>
        <label className="case">
          <input type="checkbox" checked={publiee} onChange={(e) => setPubliee(e.target.checked)} />
          Publier tout de suite (sinon, elle reste privée : visible par toi seul)
        </label>
        <button type="submit" className="bouton mangue large" disabled={enCours || compression}>
          <Icone nom="coche" />
          {enCours ? "Enregistrement…" : recette ? "Enregistrer les modifications" : publiee ? "Publier ma recette" : "Enregistrer ma recette"}
        </button>
      </div>
    </form>
  );
}
