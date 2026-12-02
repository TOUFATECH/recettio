"use client";

// Bouton « Publier / Dépublier » réservé à l'auteur d'une recette (recettes créées par l'IA ou par le membre).
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Icone from "@/components/Icone";
import { publierRecette } from "@/app/recettes/actions";

/** Propriétés : identifiant de la recette et état actuel de publication. */
type BoutonPublierProps = { recetteId: string; publiee: boolean };

/** Bascule la visibilité de la recette et affiche le résultat. */
export default function BoutonPublier({ recetteId, publiee }: BoutonPublierProps) {
  const [enCours, demarrer] = useTransition();
  const [message, setMessage] = useState<{ ok: boolean; texte: string } | null>(null);
  const router = useRouter();

  /** Envoie la demande de (dé)publication puis rafraîchit la page. */
  function cliquer() {
    demarrer(async () => {
      const r = await publierRecette(recetteId, !publiee);
      setMessage(r.ok ? { ok: true, texte: r.message } : { ok: false, texte: r.erreur });
      if (r.ok) router.refresh();
    });
  }

  return (
    <div className="pile">
      <button type="button" className={`bouton petit ${publiee ? "bouton-secondaire" : "mangue"}`} onClick={cliquer} disabled={enCours}>
        <Icone nom={publiee ? "croix" : "globe"} />
        {enCours ? "Un instant…" : publiee ? "Dépublier (rendre privée)" : "Publier pour tout le monde"}
      </button>
      <p aria-live="polite" className={message ? `message ${message.ok ? "ok" : "erreur"}` : "visuellement-cache"}>{message?.texte}</p>
    </div>
  );
}
