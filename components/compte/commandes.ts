// Constantes des commandes de courses, partagées entre le formulaire (navigateur) et les actions serveur.
import type { StatutCommande } from "@/types/base";

/** Créneaux proposés au membre (texte enregistré tel quel dans commandes.creneau). */
export const CRENEAUX = ["Aujourd'hui en fin de journée", "Demain matin", "Demain après-midi", "Je serai appelé"] as const;

/** Étapes normales du suivi d'une commande, dans l'ordre (frise de /commandes/[id]). */
export const ETAPES_SUIVI: StatutCommande[] = ["envoyee", "acceptee", "prete", "livree"];

/**
 * Téléphone français ou de Mayotte : 0639 12 34 56, 0269…, +262 639…, +33 6…
 * Espaces, points, tirets et parenthèses sont ignorés avant la vérification.
 */
export function telephoneValide(saisie: string): boolean {
  const chiffres = saisie.replace(/[\s.()-]/g, "");
  return /^(?:0|\+33|0033|\+262|00262)[1-9]\d{8}$/.test(chiffres);
}
