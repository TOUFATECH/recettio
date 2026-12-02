"use client";

// Formulaire de connexion (e-mail + mot de passe) relié à la Server Action connecter.
import Link from "next/link";
import { useActionState } from "react";
import { connecter, type EtatFormulaire } from "@/app/auth/actions";
import BoutonEnvoi from "./BoutonEnvoi";
import ChampMotDePasse from "./ChampMotDePasse";
import MessageEtat from "./MessageEtat";
import styles from "./auth.module.scss";

/** Propriétés : page où revenir après la connexion (déjà validée par la page). */
type FormulaireConnexionProps = { suite: string | null };

/** Formulaire de connexion ; l'e-mail saisi est conservé en cas d'erreur. */
export default function FormulaireConnexion({ suite }: FormulaireConnexionProps) {
  const [etat, action] = useActionState<EtatFormulaire, FormData>(connecter, null);
  const emailPrecedent = etat && !etat.ok ? etat.email : undefined;
  const inscription = suite ? `/inscription?suite=${encodeURIComponent(suite)}` : "/inscription";

  return (
    <form action={action} className={styles.formulaire}>
      {suite && <input type="hidden" name="suite" value={suite} />}
      <div className="champ">
        <label htmlFor="connexion-email">Adresse e-mail</label>
        <input id="connexion-email" name="email" type="email" autoComplete="email" inputMode="email" required maxLength={254} defaultValue={emailPrecedent} />
      </div>
      <ChampMotDePasse nom="motDePasse" libelle="Mot de passe" autoComplete="current-password" />
      <MessageEtat etat={etat} />
      <BoutonEnvoi enCours="Connexion…">Me connecter</BoutonEnvoi>
      <div className={styles.liens}>
        <Link href="/mot-de-passe-oublie">Mot de passe oublié ?</Link>
        <Link href={inscription}>Créer un compte</Link>
      </div>
    </form>
  );
}
