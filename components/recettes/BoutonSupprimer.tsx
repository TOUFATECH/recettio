"use client";

// Suppression d'une recette par son auteur, avec une confirmation affichée dans la page (pas de fenêtre système).
import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Icone from "@/components/Icone";
import { supprimerRecette } from "@/app/recettes/actions";
import styles from "./composants.module.scss";

/** Propriétés : recette à supprimer et son titre (pour la question de confirmation). */
type BoutonSupprimerProps = { recetteId: string; titre: string };

/** Bouton « Supprimer » puis « Oui, supprimer » / « Annuler ». */
export default function BoutonSupprimer({ recetteId, titre }: BoutonSupprimerProps) {
  const [confirmer, setConfirmer] = useState(false);
  const [erreur, setErreur] = useState("");
  const [enCours, demarrer] = useTransition();
  const router = useRouter();
  const annuler = useRef<HTMLButtonElement>(null);

  // À l'ouverture de la confirmation, le focus va sur « Annuler » (choix sans risque).
  useEffect(() => {
    if (confirmer) annuler.current?.focus();
  }, [confirmer]);

  /** Supprime la recette puis renvoie vers « Mes recettes ». */
  function supprimer() {
    demarrer(async () => {
      const r = await supprimerRecette(recetteId);
      if (r.ok) router.push("/mes-recettes");
      else setErreur(r.erreur);
    });
  }

  if (!confirmer) {
    return (
      <button type="button" className="bouton petit bouton-secondaire" onClick={() => setConfirmer(true)}>
        <Icone nom="poubelle" />Supprimer
      </button>
    );
  }

  return (
    <div className={styles.confirmation} role="group" aria-label="Confirmer la suppression">
      <p>Supprimer définitivement « {titre} » ? Cette action est irréversible.</p>
      <div className="ligne">
        <button type="button" className="bouton petit corail" onClick={supprimer} disabled={enCours}>
          <Icone nom="poubelle" />{enCours ? "Suppression…" : "Oui, supprimer"}
        </button>
        <button type="button" ref={annuler} className="bouton petit bouton-secondaire" onClick={() => setConfirmer(false)} disabled={enCours}>
          Annuler
        </button>
      </div>
      <p aria-live="polite" className={erreur ? "message erreur" : "visuellement-cache"}>{erreur}</p>
    </div>
  );
}
