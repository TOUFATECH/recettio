"use client";

// Formulaire « Crée-la avec l'IA » : envoie produits, envie et contraintes à la Server Action genererEtEnregistrer,
// affiche « Création en cours… » pendant la génération puis l'erreur éventuelle (sinon, redirection vers la recette).
import { useActionState } from "react";
import Icone from "@/components/Icone";
import { genererEtEnregistrer, type ResultatGeneration } from "./actions";
import styles from "./resultats.module.scss";

/** Données de départ transmises par la page des résultats. */
type GenererRecetteProps = {
  produits: string[];
  envie: string;
  regimes: string[];
  exclusions: string[];
  portions: number;
};

/** Formulaire de génération d'une recette par l'IA (membre connecté). */
export default function GenererRecette({ produits, envie, regimes, exclusions, portions }: GenererRecetteProps) {
  const [etat, action, enCours] = useActionState<ResultatGeneration | null, FormData>(genererEtEnregistrer, null);

  return (
    <form action={action} className={styles.generation} aria-busy={enCours}>
      <input type="hidden" name="produits" value={produits.join(",")} />
      <input type="hidden" name="envie" value={envie} />
      <input type="hidden" name="regimes" value={regimes.join(",")} />
      <input type="hidden" name="exclusions" value={exclusions.join(",")} />
      <label className={`champ ${styles.portions}`}>
        Pour combien de personnes ?
        <input type="number" name="portions" min={1} max={50} defaultValue={portions} inputMode="numeric" required />
      </label>
      <button type="submit" className="bouton mangue" disabled={enCours}>
        <Icone nom="etincelles" />
        {enCours ? "Création en cours…" : "Créer ma recette avec l'IA"}
      </button>
      <div aria-live="polite" className={styles.etatGeneration}>
        {enCours && <p className="texte-doux">L'IA écrit ta recette, cela peut prendre jusqu'à une minute…</p>}
        {!enCours && etat && !etat.ok && <p className="message erreur">{etat.erreur}</p>}
      </div>
    </form>
  );
}
