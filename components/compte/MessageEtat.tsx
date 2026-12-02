// Zone de message d'un formulaire (succès ou erreur), toujours présente pour être annoncée par les lecteurs d'écran.

/** État minimal attendu : celui renvoyé par les Server Actions (succès + message, ou erreur). */
export type EtatMessage = null | { ok: true; message: string } | { ok: false; erreur: string };

/** Affiche le message de l'état ; la zone aria-live reste dans la page même vide. */
export default function MessageEtat({ etat }: { etat: EtatMessage }) {
  return (
    <div aria-live="polite" role="status">
      {etat && (
        <p className={`message ${etat.ok ? "ok" : "erreur"}`}>{etat.ok ? etat.message : etat.erreur}</p>
      )}
    </div>
  );
}
