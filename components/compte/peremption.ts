// Calculs de péremption du garde-manger (stock), partagés entre la page serveur et la liste interactive.

/** Date du jour à Mayotte au format AAAA-MM-JJ (même référence pour le serveur et le navigateur). */
export function aujourdhuiMayotte(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Indian/Mayotte", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
}

/** Nombre de jours entre aujourd'hui et la date de péremption (négatif si dépassée), ou null sans date. */
export function joursAvant(peremption: string | null, aujourdhui: string): number | null {
  if (!peremption) return null;
  const date = Date.parse(`${peremption.slice(0, 10)}T00:00:00Z`);
  const jour = Date.parse(`${aujourdhui}T00:00:00Z`);
  if (Number.isNaN(date) || Number.isNaN(jour)) return null;
  return Math.round((date - jour) / 86_400_000);
}

/** État de fraîcheur d'un produit : périmé, bientôt (≤ 3 jours) ou correct. */
export type Fraicheur = "perime" | "bientot" | "ok";

/** Fraîcheur selon le nombre de jours restants. */
export function fraicheur(jours: number | null): Fraicheur {
  if (jours === null) return "ok";
  if (jours < 0) return "perime";
  return jours <= 3 ? "bientot" : "ok";
}

/** Texte du badge : « Périmé », « Périme aujourd'hui », « Périme demain », « Périme dans 3 j ». */
export function texteFraicheur(jours: number | null): string {
  if (jours === null) return "";
  if (jours < 0) return "Périmé";
  if (jours === 0) return "Périme aujourd'hui";
  if (jours === 1) return "Périme demain";
  return `Périme dans ${jours} j`;
}
