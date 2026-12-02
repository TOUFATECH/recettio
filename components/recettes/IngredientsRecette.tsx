"use client";

// Cœur interactif de la fiche recette : nombre de personnes (les quantités se recalculent), onglets
// Ingrédients / Étapes, répartition « À acheter / Déjà chez toi » selon le stock du membre,
// ajout à la liste de courses, partage WhatsApp et lancement du mode pas-à-pas.
import Link from "next/link";
import { useId, useRef, useState, useTransition, type KeyboardEvent } from "react";
import Icone from "@/components/Icone";
import { ajouterAuxCourses } from "@/app/recettes/actions";
import { formaterDuree, formaterQuantite } from "@/lib/format";
import type { Etape } from "@/types/base";
import { classer, type IngredientFiche, type ProduitDuStock } from "./ingredients";
import styles from "./IngredientsRecette.module.scss";

/** Propriétés : la recette, ses ingrédients, le stock du membre (null = visiteur) et l'adresse absolue de la page. */
type IngredientsRecetteProps = {
  recette: { id: string; slug: string; titre: string; portions: number; etapes: Etape[]; a_preparer: string[] };
  ingredients: IngredientFiche[];
  stock: ProduitDuStock[] | null;
  adresse: string;
};

/** Onglets de la fiche. */
type Onglet = "ingredients" | "etapes";

/** Durée d'un minuteur d'étape, lisible : 90 → « 2 min », 30 → « 30 s ». */
function dureeMinuteur(secondes: number): string {
  return secondes >= 60 ? formaterDuree(Math.round(secondes / 60)) : `${secondes} s`;
}

/** Ligne d'ingrédient : « 500 g » en gras, puis le nom, et la mention facultatif. */
function LigneIngredient({ ingredient, facteur }: { ingredient: IngredientFiche; facteur: number }) {
  const quantite = formaterQuantite(ingredient.quantite, ingredient.unite, facteur);
  return (
    <>
      {quantite && <strong>{quantite} </strong>}
      {ingredient.nom}
      {ingredient.optionnel && <span className="texte-doux"> (facultatif)</span>}
    </>
  );
}

/** Portions, ingrédients, étapes et actions de la fiche recette. */
export default function IngredientsRecette({ recette, ingredients, stock, adresse }: IngredientsRecetteProps) {
  const [portions, setPortions] = useState(recette.portions);
  const [onglet, setOnglet] = useState<Onglet>("ingredients");
  const [message, setMessage] = useState<{ ok: boolean; texte: string } | null>(null);
  const [enCours, demarrer] = useTransition();
  const id = useId();
  const onglets = useRef<Record<Onglet, HTMLButtonElement | null>>({ ingredients: null, etapes: null });

  const facteur = portions / recette.portions;
  const connecte = stock !== null;
  const avecStock = stock !== null && stock.length > 0;
  const groupes = avecStock ? classer(ingredients, stock) : null;
  const suite = `/connexion?suite=${encodeURIComponent(`/recettes/${recette.slug}`)}`;

  // Message WhatsApp : titre, ingrédients aux quantités choisies et adresse de la page.
  const texteWhatsApp = [
    `${recette.titre} (${portions} personne${portions > 1 ? "s" : ""})`,
    "",
    "Ingrédients :",
    ...ingredients.map((i) => `- ${[formaterQuantite(i.quantite, i.unite, facteur), i.nom].filter(Boolean).join(" ")}${i.optionnel ? " (facultatif)" : ""}`),
    "",
    `La recette sur Recettio : ${adresse}`,
  ].join("\n");

  /** Change d'onglet avec les flèches du clavier (motif « onglets » WAI-ARIA). */
  function clavierOnglets(e: KeyboardEvent<HTMLButtonElement>) {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight" && e.key !== "Home" && e.key !== "End") return;
    e.preventDefault();
    const suivant: Onglet = e.key === "Home" ? "ingredients" : e.key === "End" ? "etapes" : onglet === "ingredients" ? "etapes" : "ingredients";
    setOnglet(suivant);
    onglets.current[suivant]?.focus();
  }

  /** Ajoute à la liste de courses : seulement les manquants si le membre a un stock, sinon tout. */
  function ajouter() {
    demarrer(async () => {
      const r = await ajouterAuxCourses(recette.id, portions, avecStock);
      setMessage(r.ok ? { ok: true, texte: r.message } : { ok: false, texte: r.erreur });
    });
  }

  return (
    <section className={styles.panneau} aria-label="Ingrédients et étapes">
      <div className={styles.portions}>
        <span id={`${id}-portions`} className={styles.libelle}><Icone nom="personnes" />Pour</span>
        <div className={styles.stepper} role="group" aria-labelledby={`${id}-portions`}>
          <button type="button" className="bouton-icone" onClick={() => setPortions((p) => Math.max(1, p - 1))} disabled={portions <= 1} aria-label="Une personne de moins">
            <span aria-hidden="true">−</span>
          </button>
          <output aria-live="polite" className={styles.nombre}>
            {portions}<span className="visuellement-cache"> personne{portions > 1 ? "s" : ""}</span>
          </output>
          <button type="button" className="bouton-icone" onClick={() => setPortions((p) => Math.min(50, p + 1))} disabled={portions >= 50} aria-label="Une personne de plus">
            <span aria-hidden="true">+</span>
          </button>
        </div>
        <span aria-hidden="true" className={styles.libelle}>personne{portions > 1 ? "s" : ""}</span>
      </div>

      <div role="tablist" aria-label="Contenu de la recette" className={styles.onglets}>
        {(["ingredients", "etapes"] as const).map((o) => (
          <button
            key={o}
            ref={(el) => { onglets.current[o] = el; }}
            type="button"
            role="tab"
            id={`${id}-onglet-${o}`}
            aria-selected={onglet === o}
            aria-controls={`${id}-panneau-${o}`}
            tabIndex={onglet === o ? 0 : -1}
            onClick={() => setOnglet(o)}
            onKeyDown={clavierOnglets}
          >
            {o === "ingredients" ? `Ingrédients (${ingredients.length})` : `Étapes (${recette.etapes.length})`}
          </button>
        ))}
      </div>

      <div role="tabpanel" id={`${id}-panneau-ingredients`} aria-labelledby={`${id}-onglet-ingredients`} hidden={onglet !== "ingredients"} className={styles.contenu}>
        {groupes ? (
          <>
            <div className={`tuile nuit ${styles.aAcheter}`}>
              <h3 className="ligne"><Icone nom="panier" />À acheter ({groupes.aAcheter.length})</h3>
              {groupes.aAcheter.length > 0 ? (
                <ul>
                  {groupes.aAcheter.map((i) => (
                    <li key={i.id}><LigneIngredient ingredient={i} facteur={facteur} /></li>
                  ))}
                </ul>
              ) : (
                <p>Tu as tout ce qu'il faut : à tes casseroles !</p>
              )}
            </div>
            {groupes.dejaLa.length > 0 && (
              <div>
                <h3>Déjà chez toi ({groupes.dejaLa.length})</h3>
                <ul className="puces">
                  {groupes.dejaLa.map((i) => (
                    <li key={i.id} className={`puce ${styles.dejaLa}`}>
                      <Icone nom="coche" taille={18} />
                      <span><LigneIngredient ingredient={i} facteur={facteur} /></span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {groupes.autres.length > 0 && (
              <div>
                <h3>Basiques et facultatifs</h3>
                <ul className={styles.liste}>
                  {groupes.autres.map((i) => (
                    <li key={i.id}><LigneIngredient ingredient={i} facteur={facteur} /></li>
                  ))}
                </ul>
              </div>
            )}
          </>
        ) : (
          <>
            <ul className={styles.liste}>
              {ingredients.map((i) => (
                <li key={i.id}><LigneIngredient ingredient={i} facteur={facteur} /></li>
              ))}
            </ul>
            {connecte && (
              <p className="texte-doux">
                Astuce : <Link href="/stock">remplis ton stock</Link> pour voir d'un coup d'œil ce qu'il te manque.
              </p>
            )}
          </>
        )}

        {recette.a_preparer.length > 0 && (
          <div className={`tuile mangue ${styles.aPreparer}`}>
            <h3 className="ligne"><Icone nom="horloge" />À préparer avant</h3>
            <ul>
              {recette.a_preparer.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <div role="tabpanel" id={`${id}-panneau-etapes`} aria-labelledby={`${id}-onglet-etapes`} hidden={onglet !== "etapes"} className={styles.contenu}>
        <ol className={styles.etapes}>
          {recette.etapes.map((e, n) => (
            <li key={n}>
              <p>{e.texte}</p>
              {e.minuteur_s ? (
                <span className="badge neutre"><Icone nom="minuteur" />{dureeMinuteur(e.minuteur_s)}</span>
              ) : null}
            </li>
          ))}
        </ol>
      </div>

      <div className={styles.actions}>
        {connecte ? (
          <button type="button" className="bouton mangue large" onClick={ajouter} disabled={enCours || (groupes !== null && groupes.aAcheter.length === 0)}>
            <Icone nom="panier" />{enCours ? "Ajout en cours…" : "Ajouter à ma liste de courses"}
          </button>
        ) : (
          <Link href={suite} className="bouton mangue large"><Icone nom="panier" />Ajouter à ma liste de courses</Link>
        )}
        <p aria-live="polite" className={message ? `message ${message.ok ? "ok" : "erreur"}` : "visuellement-cache"}>
          {message?.texte}
          {message?.ok && <> <Link href="/courses">Voir ma liste</Link></>}
        </p>
        <a href={`https://wa.me/?text=${encodeURIComponent(texteWhatsApp)}`} className="bouton succes large" target="_blank" rel="noopener noreferrer">
          <Icone nom="whatsapp" />Envoyer sur WhatsApp<span className="visuellement-cache"> (nouvel onglet)</span>
        </a>
        <Link href={`/recettes/${recette.slug}/pas-a-pas`} className="bouton large">
          <Icone nom="lecture" />Lancer le pas-à-pas
        </Link>
      </div>
    </section>
  );
}
