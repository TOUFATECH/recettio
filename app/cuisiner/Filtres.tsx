"use client";

// Filtres communs aux trois modes : régimes (puces à bascule), temps maximal et catégorie de plat.
import { formaterDuree, LIBELLES_CATEGORIES, LIBELLES_REGIMES, REGIMES } from "@/lib/format";
import type { Categorie, Regime } from "@/types/base";
import styles from "./cuisiner.module.scss";

/** Temps maximaux proposés, en minutes. */
const TEMPS = [15, 30, 45, 60, 90] as const;

/** Valeurs des filtres et fonctions de mise à jour. */
type FiltresProps = {
  regimes: Regime[];
  onRegimes: (regimes: Regime[]) => void;
  temps: number | null;
  onTemps: (temps: number | null) => void;
  categorie: Categorie | null;
  onCategorie: (categorie: Categorie | null) => void;
};

/** Bloc de filtres. */
export default function Filtres({ regimes, onRegimes, temps, onTemps, categorie, onCategorie }: FiltresProps) {
  /** Coche ou décoche un régime. */
  const basculer = (r: Regime) => onRegimes(regimes.includes(r) ? regimes.filter((x) => x !== r) : [...regimes, r]);
  // Une durée venue de l'adresse (ex. 20 min) est ajoutée à la liste pour rester sélectionnée.
  const durees: number[] = temps !== null && !(TEMPS as readonly number[]).includes(temps) ? [...TEMPS, temps].sort((a, b) => a - b) : [...TEMPS];

  return (
    <fieldset className={styles.filtres}>
      <legend className={styles.sousTitre}>Mes préférences</legend>
      <div className={styles.groupe}>
        <p className={styles.etiquette} id="libelle-regimes">Régimes</p>
        <ul className="puces" aria-labelledby="libelle-regimes">
          {REGIMES.map((r) => (
            <li key={r}>
              <button type="button" className="puce" aria-pressed={regimes.includes(r)} onClick={() => basculer(r)}>
                {LIBELLES_REGIMES[r]}
              </button>
            </li>
          ))}
        </ul>
      </div>
      <div className={styles.selecteurs}>
        <label className="champ">
          Temps maximal
          <select value={temps ?? ""} onChange={(e) => onTemps(e.target.value ? Number(e.target.value) : null)}>
            <option value="">Pas de limite</option>
            {durees.map((t) => (
              <option key={t} value={t}>
                {formaterDuree(t)}
              </option>
            ))}
          </select>
        </label>
        <label className="champ">
          Catégorie
          <select value={categorie ?? ""} onChange={(e) => onCategorie(e.target.value ? (e.target.value as Categorie) : null)}>
            <option value="">Toutes</option>
            {(Object.keys(LIBELLES_CATEGORIES) as Categorie[]).map((c) => (
              <option key={c} value={c}>
                {LIBELLES_CATEGORIES[c]}
              </option>
            ))}
          </select>
        </label>
      </div>
    </fieldset>
  );
}
