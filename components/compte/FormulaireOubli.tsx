"use client";

// Formulaire « Mot de passe oublié » : demande d'un lien de réinitialisation par e-mail.
import Link from "next/link";
import { useActionState } from "react";
import { demanderReinitialisation, type EtatFormulaire } from "@/app/auth/actions";
import BoutonEnvoi from "./BoutonEnvoi";
import MessageEtat from "./MessageEtat";
import styles from "./auth.module.scss";

/** Formulaire d'oubli de mot de passe (même réponse que le compte existe ou non). */
export default function FormulaireOubli() {
  const [etat, action] = useActionState<EtatFormulaire, FormData>(demanderReinitialisation, null);
  const emailPrecedent = etat && !etat.ok ? etat.email : undefined;

  return (
    <form action={action} className={styles.formulaire}>
      <div className="champ">
        <label htmlFor="oubli-email">Adresse e-mail de ton compte</label>
        <input id="oubli-email" name="email" type="email" autoComplete="email" inputMode="email" required maxLength={254} defaultValue={emailPrecedent} />
      </div>
      <MessageEtat etat={etat} />
      <BoutonEnvoi enCours="Envoi du lien…">Recevoir un lien</BoutonEnvoi>
      <div className={styles.liens}>
        <Link href="/connexion">Retour à la connexion</Link>
      </div>
    </form>
  );
}
