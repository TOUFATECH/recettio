"use client";

// Bouton d'envoi de formulaire qui se désactive et change de texte pendant l'envoi (Server Action en cours).
import { useFormStatus } from "react-dom";
import type { ReactNode } from "react";

/** Propriétés : texte normal, texte pendant l'envoi, classes CSS, désactivation supplémentaire. */
type BoutonEnvoiProps = { children: ReactNode; enCours?: string; className?: string; desactive?: boolean };

/** Bouton « submit » relié à l'état du formulaire parent (évite les doubles envois). */
export default function BoutonEnvoi({ children, enCours = "Envoi…", className = "bouton large", desactive = false }: BoutonEnvoiProps) {
  const { pending } = useFormStatus();
  const inactif = pending || desactive;
  return (
    <button type="submit" className={className} disabled={inactif} aria-disabled={inactif}>
      {pending ? enCours : children}
    </button>
  );
}
