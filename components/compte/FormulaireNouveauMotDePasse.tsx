"use client";

// Formulaire « nouveau mot de passe » (après le lien reçu par e-mail, ou depuis /compte) : saisie + confirmation.
import Link from "next/link";
import { useActionState } from "react";
import { changerMotDePasse, type EtatFormulaire } from "@/app/auth/actions";
import BoutonEnvoi from "./BoutonEnvoi";
import ChampMotDePasse from "./ChampMotDePasse";
import MessageEtat from "./MessageEtat";
import styles from "./auth.module.scss";

/** Propriétés : lien affiché après le succès (ex. vers /compte), facultatif. */
type FormulaireNouveauMotDePasseProps = { lienApres?: { href: string; texte: string } };

/** Formulaire de changement de mot de passe pour le membre connecté. */
export default function FormulaireNouveauMotDePasse({ lienApres }: FormulaireNouveauMotDePasseProps) {
  const [etat, action] = useActionState<EtatFormulaire, FormData>(changerMotDePasse, null);

  return (
    <form action={action} className={styles.formulaire}>
      <ChampMotDePasse nom="motDePasse" libelle="Nouveau mot de passe" autoComplete="new-password" minLength={10} aide="Au moins 10 caractères ; 3 ou 4 mots au hasard reliés par des tirets, c'est solide et facile à retenir." />
      <ChampMotDePasse nom="confirmation" libelle="Confirme le nouveau mot de passe" autoComplete="new-password" minLength={10} />
      <MessageEtat etat={etat} />
      <BoutonEnvoi enCours="Enregistrement…">Enregistrer le mot de passe</BoutonEnvoi>
      {etat?.ok && lienApres && (
        <Link href={lienApres.href} className="bouton bouton-secondaire">{lienApres.texte}</Link>
      )}
    </form>
  );
}
