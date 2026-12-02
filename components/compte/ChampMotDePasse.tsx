"use client";

// Champ mot de passe avec bouton « Afficher / Masquer » (utile sur mobile pour éviter les fautes de frappe).
import { useId, useState, type ReactNode } from "react";
import styles from "./auth.module.scss";

/** Propriétés : nom du champ, libellé, autocomplete (current-password ou new-password), aide facultative. */
type ChampMotDePasseProps = {
  nom: string;
  libelle: string;
  autoComplete: "current-password" | "new-password";
  minLength?: number;
  aide?: ReactNode;
};

/** Champ mot de passe accessible : libellé relié, aide décrite, bouton de visibilité au clavier. */
export default function ChampMotDePasse({ nom, libelle, autoComplete, minLength, aide }: ChampMotDePasseProps) {
  const [visible, setVisible] = useState(false);
  const id = useId();
  const idAide = `${id}-aide`;
  return (
    <div className="champ">
      <label htmlFor={id}>{libelle}</label>
      <div className={styles.motDePasse}>
        <input
          id={id}
          name={nom}
          type={visible ? "text" : "password"}
          autoComplete={autoComplete}
          required
          minLength={minLength}
          maxLength={72}
          aria-describedby={aide ? idAide : undefined}
        />
        <button type="button" className="bouton petit bouton-secondaire" aria-pressed={visible} onClick={() => setVisible((v) => !v)}>
          {visible ? "Masquer" : "Afficher"}
          <span className="visuellement-cache"> le mot de passe</span>
        </button>
      </div>
      {aide && <span id={idAide} className="aide">{aide}</span>}
    </div>
  );
}
