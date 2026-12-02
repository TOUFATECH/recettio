"use client";

// Bouton « Annuler la commande » avec confirmation en deux temps (évite une annulation par erreur).
import { useActionState, useState } from "react";
import { annulerCommande, type EtatCommande } from "@/app/commandes/actions";
import BoutonEnvoi from "./BoutonEnvoi";
import MessageEtat from "./MessageEtat";
import styles from "./commandes.module.scss";

/** Propriétés : identifiant de la commande à annuler. */
export default function BoutonAnnulerCommande({ id }: { id: string }) {
  const [etat, action] = useActionState<EtatCommande, FormData>(annulerCommande, null);
  const [confirmer, setConfirmer] = useState(false);

  return (
    <div className={styles.annulation}>
      <MessageEtat etat={etat} />
      {!confirmer ? (
        <button type="button" className="bouton bouton-secondaire" onClick={() => setConfirmer(true)}>
          Annuler la commande
        </button>
      ) : (
        <form action={action} className={styles.confirmation}>
          <input type="hidden" name="id" value={id} />
          <p>Tu confirmes l'annulation de cette commande ?</p>
          <BoutonEnvoi enCours="Annulation…" className="bouton corail">Oui, annuler</BoutonEnvoi>
          <button type="button" className="bouton bouton-secondaire" onClick={() => setConfirmer(false)}>
            Non, la garder
          </button>
        </form>
      )}
    </div>
  );
}
