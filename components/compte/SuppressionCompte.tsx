"use client";

// Suppression définitive du compte (RGPD) : le membre doit écrire « SUPPRIMER » pour confirmer.
import { useActionState, useState } from "react";
import { supprimerCompte, type EtatCompte } from "@/app/compte/actions";
import BoutonEnvoi from "./BoutonEnvoi";
import MessageEtat from "./MessageEtat";
import styles from "./compte.module.scss";

/** Formulaire de suppression : bouton actif seulement quand « SUPPRIMER » est écrit exactement. */
export default function SuppressionCompte() {
  const [etat, action] = useActionState<EtatCompte, FormData>(supprimerCompte, null);
  const [saisie, setSaisie] = useState("");
  // Après une réponse du serveur, le formulaire est vidé par React : on remet la saisie à zéro aussi.
  const [etatVu, setEtatVu] = useState<EtatCompte>(etat);
  if (etat !== etatVu) {
    setEtatVu(etat);
    setSaisie("");
  }

  return (
    <form action={action} className={styles.formulaire}>
      <p>
        La suppression est <strong>définitive</strong> : ton profil, ton stock, ta liste de courses, tes favoris, tes commandes,
        tes recettes publiées et leurs photos sont effacés.
      </p>
      <div className="champ">
        <label htmlFor="suppression-confirmation">Pour confirmer, écris SUPPRIMER</label>
        <input
          id="suppression-confirmation"
          name="confirmation"
          type="text"
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          required
          value={saisie}
          onChange={(e) => setSaisie(e.target.value)}
        />
      </div>
      <MessageEtat etat={etat} />
      {/* Bouton inactif tant que la confirmation n'est pas exacte (le serveur revérifie de son côté). */}
      <BoutonEnvoi enCours="Suppression…" className="bouton corail" desactive={saisie !== "SUPPRIMER"}>
        Supprimer mon compte
      </BoutonEnvoi>
    </form>
  );
}
