"use client";

// Formulaire d'inscription : pseudo, e-mail, mot de passe (10 caractères minimum) et acceptation des CGU.
import Link from "next/link";
import { useActionState } from "react";
import { inscrire, type EtatFormulaire } from "@/app/auth/actions";
import BoutonEnvoi from "./BoutonEnvoi";
import ChampMotDePasse from "./ChampMotDePasse";
import MessageEtat from "./MessageEtat";
import styles from "./auth.module.scss";

/** Propriétés : page où revenir après l'inscription (si la session est ouverte tout de suite). */
type FormulaireInscriptionProps = { suite: string | null };

/** Formulaire d'inscription ; une fois envoyé avec succès, il laisse place au message « Vérifie ta boîte mail ». */
export default function FormulaireInscription({ suite }: FormulaireInscriptionProps) {
  const [etat, action] = useActionState<EtatFormulaire, FormData>(inscrire, null);
  const precedent = etat && !etat.ok ? etat : null;

  if (etat?.ok) {
    return (
      <div className="pile">
        <MessageEtat etat={etat} />
        <p>Le lien d'activation est valable 24 heures. Tu ne le trouves pas ? Vérifie l'adresse saisie et réessaie plus tard.</p>
        <Link href="/connexion" className="bouton bouton-secondaire">J'ai activé mon compte : me connecter</Link>
      </div>
    );
  }

  return (
    <form action={action} className={styles.formulaire}>
      {suite && <input type="hidden" name="suite" value={suite} />}
      <div className="champ">
        <label htmlFor="inscription-pseudo">Pseudo</label>
        <input id="inscription-pseudo" name="pseudo" type="text" autoComplete="nickname" required minLength={2} maxLength={40} defaultValue={precedent?.pseudo} aria-describedby="inscription-pseudo-aide" />
        <span id="inscription-pseudo-aide" className="aide">Affiché sur les recettes que tu publies (2 à 40 caractères).</span>
      </div>
      <div className="champ">
        <label htmlFor="inscription-email">Adresse e-mail</label>
        <input id="inscription-email" name="email" type="email" autoComplete="email" inputMode="email" required maxLength={254} defaultValue={precedent?.email} />
      </div>
      <ChampMotDePasse
        nom="motDePasse"
        libelle="Mot de passe"
        autoComplete="new-password"
        minLength={10}
        aide={
          <ul className={styles.conseils}>
            <li>Au moins 10 caractères.</li>
            <li>Le plus simple : 3 ou 4 mots au hasard reliés par des tirets, faciles à retenir pour toi seul.</li>
            <li>Évite ton prénom, ta date de naissance ou un mot de passe déjà utilisé ailleurs.</li>
          </ul>
        }
      />
      <label className={`case ${styles.caseLongue}`}>
        <input type="checkbox" name="cgu" value="oui" required />
        <span>
          J'accepte les <Link href="/cgu" target="_blank">conditions d'utilisation<span className="visuellement-cache"> (nouvel onglet)</span></Link> et j'ai lu la{" "}
          <Link href="/confidentialite" target="_blank">politique de confidentialité<span className="visuellement-cache"> (nouvel onglet)</span></Link>.
        </span>
      </label>
      <MessageEtat etat={etat} />
      <BoutonEnvoi enCours="Création du compte…">Créer mon compte</BoutonEnvoi>
      <div className={styles.liens}>
        <Link href={suite ? `/connexion?suite=${encodeURIComponent(suite)}` : "/connexion"}>J'ai déjà un compte</Link>
      </div>
    </form>
  );
}
