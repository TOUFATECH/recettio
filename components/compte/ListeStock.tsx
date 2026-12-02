"use client";

// Liste interactive du garde-manger : quantités modifiables, suppression instantanée (useOptimistic),
// alertes de péremption et bouton « Que cuisiner avec mon stock ? ».
import Link from "next/link";
import { useOptimistic, useState, useTransition, type FormEvent } from "react";
import Icone from "@/components/Icone";
import { formaterDate } from "@/lib/format";
import { modifierQuantiteStock, supprimerDuStock, viderPerimes } from "@/app/stock/actions";
import type { LigneStock } from "@/types/base";
import { fraicheur, joursAvant, texteFraicheur } from "./peremption";
import styles from "./stock.module.scss";

/** Propriétés : lignes du stock (déjà triées par péremption) et date du jour à Mayotte. */
type ListeStockProps = { lignes: LigneStock[]; aujourdhui: string };

/** Changements appliqués tout de suite à l'écran, en attendant la réponse du serveur. */
type Changement = { type: "quantite"; id: number; quantite: number | null } | { type: "supprimer"; id: number } | { type: "perimes" };

/** Nombre de produits envoyés à la recherche de plats (les plus urgents d'abord). */
const MAX_PRODUITS_RECHERCHE = 25;

/** Liste du stock avec actions instantanées et message annoncé aux lecteurs d'écran. */
export default function ListeStock({ lignes, aujourdhui }: ListeStockProps) {
  const [message, setMessage] = useState<{ ok: boolean; texte: string } | null>(null);
  const [, demarrer] = useTransition();
  const [affichees, appliquer] = useOptimistic(lignes, (liste: LigneStock[], c: Changement) => {
    if (c.type === "supprimer") return liste.filter((l) => l.id !== c.id);
    if (c.type === "perimes") return liste.filter((l) => fraicheur(joursAvant(l.peremption, aujourdhui)) !== "perime");
    return liste.map((l) => (l.id === c.id ? { ...l, quantite: c.quantite } : l));
  });

  /** Lance une action serveur après avoir mis l'écran à jour. */
  const executer = (changement: Changement, action: () => Promise<{ ok: true; message: string } | { ok: false; erreur: string }>) => {
    demarrer(async () => {
      appliquer(changement);
      const r = await action();
      setMessage(r.ok ? { ok: true, texte: r.message } : { ok: false, texte: r.erreur });
    });
  };

  /** Envoi du petit formulaire de quantité d'une ligne. */
  const changerQuantite = (e: FormEvent<HTMLFormElement>, id: number) => {
    e.preventDefault();
    const brut = new FormData(e.currentTarget).get("quantite");
    const texte = typeof brut === "string" ? brut.trim().replace(",", ".") : "";
    const quantite = texte === "" ? null : Number(texte);
    if (quantite !== null && !(quantite > 0)) {
      setMessage({ ok: false, texte: "La quantité doit être un nombre positif (ex. 2 ou 1,5)." });
      return;
    }
    executer({ type: "quantite", id, quantite }, () => modifierQuantiteStock(id, quantite));
  };

  const avecJours = affichees.map((l) => ({ ligne: l, jours: joursAvant(l.peremption, aujourdhui) }));
  const nbPerimes = avecJours.filter((x) => fraicheur(x.jours) === "perime").length;
  // Recherche de plats : produits non périmés, ceux qui périment bientôt en premier (liste déjà triée).
  const aCuisiner = avecJours.filter((x) => fraicheur(x.jours) !== "perime").map((x) => x.ligne.nom).slice(0, MAX_PRODUITS_RECHERCHE);
  const lienCuisiner = `/resultats?p=${encodeURIComponent(aCuisiner.join(","))}`;

  return (
    <div className={styles.liste}>
      {aCuisiner.length > 0 && (
        <Link href={lienCuisiner} className={`bouton corail large ${styles.boutonCuisiner}`}>
          <Icone nom="etincelles" />Que cuisiner avec mon stock ?
        </Link>
      )}

      <div aria-live="polite" role="status">
        {message && <p className={`message ${message.ok ? "ok" : "erreur"}`}>{message.texte}</p>}
      </div>

      {affichees.length === 0 ? (
        <div className="tuile vide">
          <Icone nom="boite" taille={40} />
          <p>Ton stock est vide. Ajoute tes produits à la main ou en photo pour savoir quoi cuisiner.</p>
        </div>
      ) : (
        <section className="tuile" aria-labelledby="titre-liste-stock">
          <div className="entre">
            <h2 id="titre-liste-stock">Mes produits ({affichees.length})</h2>
            {nbPerimes > 0 && (
              <button type="button" className="bouton petit bouton-secondaire" onClick={() => executer({ type: "perimes" }, viderPerimes)}>
                <Icone nom="poubelle" />Retirer les périmés ({nbPerimes})
              </button>
            )}
          </div>
          <ul className={styles.produits}>
            {avecJours.map(({ ligne, jours }) => {
              const etat = fraicheur(jours);
              return (
                <li key={ligne.id} className={etat === "perime" ? styles.perime : undefined}>
                  <div className={styles.infos}>
                    <span className={styles.nom}>{ligne.nom}</span>
                    {ligne.peremption && (
                      <span className={styles.date}>
                        {etat === "perime" ? "Périmé depuis le" : "À consommer avant le"} {formaterDate(ligne.peremption)}
                      </span>
                    )}
                    {etat === "perime" && <span className={`badge ${styles.badgePerime}`}><Icone nom="attention" />{texteFraicheur(jours)}</span>}
                    {etat === "bientot" && <span className="badge attention"><Icone nom="horloge" />{texteFraicheur(jours)}</span>}
                  </div>
                  <form className={styles.quantite} onSubmit={(e) => changerQuantite(e, ligne.id)}>
                    <label className="visuellement-cache" htmlFor={`quantite-${ligne.id}`}>Quantité de {ligne.nom}</label>
                    <input
                      id={`quantite-${ligne.id}`}
                      name="quantite"
                      type="text"
                      inputMode="decimal"
                      autoComplete="off"
                      defaultValue={ligne.quantite === null ? "" : String(ligne.quantite).replace(".", ",")}
                      placeholder="Qté"
                    />
                    {ligne.unite && <span className={styles.unite}>{ligne.unite}</span>}
                    <button type="submit" className="bouton-icone">
                      <Icone nom="coche" libelle={`Enregistrer la quantité de ${ligne.nom}`} />
                    </button>
                  </form>
                  <button
                    type="button"
                    className="bouton-icone"
                    onClick={() => executer({ type: "supprimer", id: ligne.id }, () => supprimerDuStock(ligne.id))}
                  >
                    <Icone nom="poubelle" libelle={`Retirer ${ligne.nom} du stock`} />
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}
