"use client";

// Préférences du membre (page /compte) : pseudo, régimes (puces), allergies à exclure (cases), langue.
import { startTransition, useActionState, useState, type FormEvent } from "react";
import { enregistrerProfil, type EtatCompte } from "@/app/compte/actions";
import { LIBELLES_ALLERGENES, LIBELLES_REGIMES, REGIMES } from "@/lib/format";
import type { Regime } from "@/types/base";
import MessageEtat from "./MessageEtat";
import styles from "./compte.module.scss";

/** Propriétés : valeurs actuelles du profil. */
type FormulaireProfilProps = { pseudo: string; regimes: Regime[]; allergies: string[] };

/** Langues proposées ; seules celles marquées disponibles peuvent être choisies. */
const LANGUES = [
  { code: "fr", libelle: "Français", disponible: true },
  { code: "en", libelle: "English", disponible: false },
  { code: "shi", libelle: "Shimaoré", disponible: false },
] as const;

/** Formulaire des préférences : les régimes sont des boutons bascule (aria-pressed) doublés de champs cachés. */
export default function FormulaireProfil({ pseudo, regimes, allergies }: FormulaireProfilProps) {
  const [etat, action, enCours] = useActionState<EtatCompte, FormData>(enregistrerProfil, null);
  const [choisis, setChoisis] = useState<Regime[]>(regimes);
  // Accord déjà donné si des régimes ou allergies sont enregistrés.
  const consentementInitial = regimes.length > 0 || allergies.length > 0;

  /** Ajoute ou retire un régime de la sélection. */
  const basculer = (r: Regime) => setChoisis((liste) => (liste.includes(r) ? liste.filter((x) => x !== r) : [...liste, r]));

  /** Envoi manuel (et non via `action`) : React ne remet pas les cases à zéro si le serveur refuse. */
  const envoyer = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const donnees = new FormData(e.currentTarget);
    startTransition(() => action(donnees));
  };

  return (
    <form onSubmit={envoyer} className={styles.formulaire}>
      <div className="champ">
        <label htmlFor="profil-pseudo">Pseudo</label>
        <input id="profil-pseudo" name="pseudo" type="text" autoComplete="nickname" required minLength={2} maxLength={40} defaultValue={pseudo} />
      </div>

      <fieldset className={styles.groupe}>
        <legend>Mes régimes</legend>
        <p className="aide texte-doux">Les recettes proposées respecteront ces régimes.</p>
        <ul className="puces">
          {REGIMES.map((r) => (
            <li key={r}>
              <button type="button" className="puce" aria-pressed={choisis.includes(r)} onClick={() => basculer(r)}>
                {LIBELLES_REGIMES[r]}
              </button>
            </li>
          ))}
        </ul>
        {choisis.map((r) => (
          <input key={r} type="hidden" name="regimes" value={r} />
        ))}
      </fieldset>

      <fieldset className={styles.groupe}>
        <legend>Allergies à exclure</legend>
        <p className="aide texte-doux">Les recettes contenant ces allergènes seront écartées. Vérifie toujours les étiquettes de tes produits.</p>
        <div className={styles.cases}>
          {Object.entries(LIBELLES_ALLERGENES).map(([code, libelle]) => (
            <label key={code} className="case">
              <input type="checkbox" name="allergies" value={code} defaultChecked={allergies.includes(code)} />
              {libelle}
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className={styles.groupe}>
        <legend>Langue du site</legend>
        <div className={styles.cases}>
          {LANGUES.map((l) => (
            <label key={l.code} className="case">
              <input type="radio" name="langue" value={l.code} defaultChecked={l.code === "fr"} disabled={!l.disponible} />
              {l.libelle}
              {!l.disponible && <span className="badge neutre">bientôt</span>}
            </label>
          ))}
        </div>
      </fieldset>

      <label className={`case ${styles.caseLongue}`}>
        <input type="checkbox" name="consentement" value="oui" defaultChecked={consentementInitial} />
        <span>
          J'accepte que Recettio enregistre mes régimes et allergies (informations pouvant concerner ma santé) pour filtrer les recettes.
          Je peux les modifier ou les effacer à tout moment.
        </span>
      </label>

      <MessageEtat etat={etat} />
      <button type="submit" className="bouton" disabled={enCours} aria-disabled={enCours}>
        {enCours ? "Enregistrement…" : "Enregistrer mes préférences"}
      </button>
    </form>
  );
}
