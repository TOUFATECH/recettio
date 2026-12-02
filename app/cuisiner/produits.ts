// Outils de la liste de produits de la page Cuisiner (navigateur et serveur) : type, comparaison, fusion sans doublon.

/** Un produit de la liste du visiteur ; aConfirmer = reconnu sur photo avec une certitude inférieure à 0,7. */
export type ProduitSaisi = { nom: string; quantite: number | null; unite: string; aConfirmer: boolean };

/** Nombre maximal de produits envoyés à la recherche. */
export const MAX_PRODUITS = 40;

/** Longueur maximale d'un nom de produit. */
export const MAX_NOM = 80;

/** Forme comparable d'un nom : sans accents, sans majuscules, espaces réduits (« Tomates » ≈ « tomate » reste distinct). */
export function comparable(nom: string): string {
  return nom.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\s+/g, " ").trim();
}

/** Nom propre : espaces réduits, virgules retirées (elles séparent les produits dans l'adresse), majuscule initiale. */
export function nettoyerNom(nom: string): string {
  const net = nom.replace(/,/g, " ").replace(/\s+/g, " ").trim().slice(0, MAX_NOM);
  return net.charAt(0).toLocaleUpperCase("fr-FR") + net.slice(1);
}

/** Ajoute des produits à la liste existante, sans doublon et dans la limite de MAX_PRODUITS. */
export function fusionner(liste: ProduitSaisi[], ajouts: ProduitSaisi[]): ProduitSaisi[] {
  const resultat = [...liste];
  const deja = new Set(liste.map((p) => comparable(p.nom)));
  for (const ajout of ajouts) {
    const nom = nettoyerNom(ajout.nom);
    const cle = comparable(nom);
    if (!cle || deja.has(cle) || resultat.length >= MAX_PRODUITS) continue;
    deja.add(cle);
    resultat.push({ ...ajout, nom });
  }
  return resultat;
}

/** Produit saisi à la main (ou venu du stock) : certain, sans quantité. */
export function produitSimple(nom: string): ProduitSaisi {
  return { nom, quantite: null, unite: "", aConfirmer: false };
}
