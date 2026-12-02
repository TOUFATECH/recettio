"use client";

// Boutons « J'aime » (compteur public) et « Favori » (signet) d'une fiche recette, mis à jour
// immédiatement à l'écran (useOptimistic) pendant que l'action serveur enregistre le choix.
import Link from "next/link";
import { startTransition, useOptimistic, useState, useTransition } from "react";
import Icone from "@/components/Icone";
import { basculerFavori, basculerLike } from "@/app/recettes/actions";
import styles from "./composants.module.scss";

/** Propriétés : recette, état initial du membre (null = visiteur) et compteur public. */
type ReactionsProps = {
  recetteId: string;
  slug: string;
  likesCount: number;
  membre: { aime: boolean; favori: boolean } | null;
};

/** État affiché des deux boutons. */
type Etat = { aime: boolean; favori: boolean; likes: number };

/** Applique une bascule à l'état affiché. */
function basculer(etat: Etat, type: "like" | "favori"): Etat {
  if (type === "favori") return { ...etat, favori: !etat.favori };
  return { ...etat, aime: !etat.aime, likes: Math.max(0, etat.likes + (etat.aime ? -1 : 1)) };
}

/** Boutons J'aime et Favori ; un visiteur est invité à se connecter. */
export default function Reactions({ recetteId, slug, likesCount, membre }: ReactionsProps) {
  const [etat, setEtat] = useState<Etat>({ aime: membre?.aime ?? false, favori: membre?.favori ?? false, likes: likesCount });
  const [affiche, appliquer] = useOptimistic(etat, basculer);
  const [, demarrer] = useTransition();
  const [message, setMessage] = useState("");

  if (!membre) {
    const connexion = `/connexion?suite=${encodeURIComponent(`/recettes/${slug}`)}`;
    return (
      <div className={styles.reactions}>
        <Link href={connexion} className="bouton-icone" aria-label={`J'aime (${likesCount}) : connecte-toi pour aimer cette recette`}>
          <Icone nom="coeur" />
        </Link>
        <span className={styles.compteur} aria-hidden="true">{likesCount}</span>
        <Link href={connexion} className="bouton-icone" aria-label="Ajouter aux favoris : connecte-toi d'abord">
          <Icone nom="signet" />
        </Link>
      </div>
    );
  }

  /** Bascule J'aime ou Favori : affichage immédiat, puis état confirmé (ou annulé) par le serveur. */
  function cliquer(type: "like" | "favori") {
    demarrer(async () => {
      appliquer(type);
      const r = type === "like" ? await basculerLike(recetteId) : await basculerFavori(recetteId);
      // Mise à jour après « await » : à remettre dans une transition pour rester liée à l'affichage optimiste.
      startTransition(() => {
        if (r.ok) {
          setEtat((e) => {
            const actif = r.actif ?? false;
            if (type === "favori") return { ...e, favori: actif };
            return { ...e, aime: actif, likes: e.aime === actif ? e.likes : Math.max(0, e.likes + (actif ? 1 : -1)) };
          });
          setMessage(r.message);
        } else {
          setMessage(r.erreur);
        }
      });
    });
  }

  return (
    <div className={styles.reactions}>
      <button
        type="button"
        className="bouton-icone"
        aria-pressed={affiche.aime}
        aria-label={`J'aime (${affiche.likes})`}
        onClick={() => cliquer("like")}
      >
        <Icone nom="coeur" plein={affiche.aime} />
      </button>
      <span className={styles.compteur} aria-hidden="true">{affiche.likes}</span>
      <button
        type="button"
        className="bouton-icone"
        aria-pressed={affiche.favori}
        aria-label="Garder dans mes favoris"
        onClick={() => cliquer("favori")}
      >
        <Icone nom="signet" plein={affiche.favori} />
      </button>
      <p className="visuellement-cache" aria-live="polite">{message}</p>
    </div>
  );
}
