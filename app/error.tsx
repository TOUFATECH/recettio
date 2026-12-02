"use client";

// Page d'erreur : affichée si une page plante (base indisponible, par exemple), avec un bouton pour réessayer.
import { useEffect } from "react";

/** Propriétés fournies par Next.js : l'erreur et une fonction pour recharger la page. */
type ErreurProps = { error: Error & { digest?: string }; reset: () => void };

/** Message simple pour le visiteur ; le détail technique reste dans la console du navigateur et les journaux du serveur. */
export default function PageErreur({ error, reset }: ErreurProps) {
  useEffect(() => {
    console.warn("Erreur d'affichage", error.digest ?? "");
  }, [error]);
  return (
    <main className="conteneur vide">
      <h1>Oups, la cuisine a un petit souci</h1>
      <p>La page n'a pas pu s'afficher. Réessaie dans un instant.</p>
      <button type="button" className="bouton" onClick={reset}>Réessayer</button>
    </main>
  );
}
