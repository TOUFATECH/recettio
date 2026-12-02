// Icônes du site en SVG intégré (trait arrondi, couleur du texte) : aucune police d'icônes ni fichier externe.

/** Noms des icônes disponibles. */
export type NomIcone =
  | "accueil" | "toque" | "photo" | "boite" | "panier" | "coeur" | "signet" | "recherche" | "plus"
  | "crayon" | "etincelles" | "horloge" | "personnes" | "feuille" | "globe" | "whatsapp" | "lecture"
  | "fleche-droite" | "retour" | "coche" | "croix" | "poubelle" | "utilisateur" | "sortie" | "minuteur"
  | "son" | "pin" | "partage" | "filtre" | "camion" | "attention";

/** Tracés de chaque icône (grille 24 × 24, trait de 2). */
const TRACES: Record<NomIcone, string> = {
  accueil: "M3 10.5 12 3l9 7.5M5 9.5V21h5v-6h4v6h5V9.5",
  toque: "M7 21h10M7 17h10v4H7zM7 17V13a4 4 0 0 1-1-7.8A4.5 4.5 0 0 1 12 3a4.5 4.5 0 0 1 6 2.2A4 4 0 0 1 17 13v4",
  photo: "M4 8h3l2-3h6l2 3h3v11H4zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z",
  boite: "M3 7l9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4M12 11v10",
  panier: "M3 4h2l2.4 11.2a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 2-1.5L21 8H6.2M10 20.5a1 1 0 1 0 0-2 1 1 0 0 0 0 2zM17 20.5a1 1 0 1 0 0-2 1 1 0 0 0 0 2z",
  coeur: "M12 20s-7.5-4.6-9.2-9.3C1.6 7.3 3.8 4 7.2 4c2 0 3.5 1.1 4.8 2.9C13.3 5.1 14.8 4 16.8 4c3.4 0 5.6 3.3 4.4 6.7C19.5 15.4 12 20 12 20z",
  signet: "M6 3h12v18l-6-4-6 4z",
  recherche: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM21 21l-5-5",
  plus: "M12 5v14M5 12h14",
  crayon: "M4 20l4-1 11-11a2.1 2.1 0 0 0-3-3L5 16zM14 6l3 3",
  etincelles: "M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z",
  horloge: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2",
  personnes: "M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21v-1a6 6 0 0 1 12 0v1M16 3.5a4 4 0 0 1 0 7M22 21v-1a6 6 0 0 0-4-5.6",
  feuille: "M5 21c0-9 5-15 15-16-1 10-7 15-15 16zM5 21l8-8",
  globe: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM3 12h18M12 3c2.5 2.5 3.8 5.5 3.8 9s-1.3 6.5-3.8 9c-2.5-2.5-3.8-5.5-3.8-9S9.5 5.5 12 3z",
  whatsapp: "M4 20l1.3-3.9A8 8 0 1 1 8 19zM9 8.5c0 3.5 3 6.5 6.5 6.5l1-1.6-2-1-1 1c-1.4-.6-2.4-1.6-3-3l1-1-1-2z",
  lecture: "M7 4l13 8-13 8z",
  "fleche-droite": "M5 12h14M13 6l6 6-6 6",
  retour: "M19 12H5M11 6l-6 6 6 6",
  coche: "M4 12.5l5 5L20 6.5",
  croix: "M6 6l12 12M18 6L6 18",
  poubelle: "M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14M10 11v6M14 11v6",
  utilisateur: "M12 12a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9zM4 21a8 8 0 0 1 16 0",
  sortie: "M15 4h4v16h-4M10 8l-4 4 4 4M6 12h11",
  minuteur: "M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM12 9v4l2.5 1.5M10 2h4",
  son: "M4 9v6h4l5 4V5L8 9zM16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12",
  pin: "M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21zM12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z",
  partage: "M18 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM6 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM18 22a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM8.6 13.5l6.8 4M15.4 6.5l-6.8 4",
  filtre: "M3 5h18l-7 8v6l-4 2v-8z",
  camion: "M2 6h12v10H2zM14 9h4l4 4v3h-8zM6.5 19.5a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM17.5 19.5a2 2 0 1 0 0-4 2 2 0 0 0 0 4z",
  attention: "M12 3l10 18H2zM12 10v5M12 18h.01",
};

/** Propriétés : nom de l'icône, libellé (icône porteuse de sens) ou décorative par défaut. */
type IconeProps = { nom: NomIcone; libelle?: string; taille?: number; plein?: boolean };

/** Affiche une icône ; sans libellé elle est cachée aux lecteurs d'écran (le texte voisin suffit). */
export default function Icone({ nom, libelle, taille, plein = false }: IconeProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={taille}
      height={taille}
      fill={plein ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      role={libelle ? "img" : undefined}
      aria-label={libelle}
      aria-hidden={libelle ? undefined : true}
      focusable="false"
    >
      <path d={TRACES[nom]} />
    </svg>
  );
}
