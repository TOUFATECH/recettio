/**
 * Référencement de l'application : titres, meta descriptions, Open Graph et textes alternatifs,
 * lus dans seo/mots-cles.json (source unique, tenue à jour avec /devdep seo).
 * Les pages personnelles (stock, courses, compte…) portent "index": false : elles ne sont pas indexées.
 */
import type { Metadata } from "next";
import seo from "../seo/mots-cles.json";

/** Référencement d'une page : mot-clé visé, variantes, <title>, meta description et indexation. */
export type PageSeo = {
  motCle: string;
  secondaires?: string[];
  titre: string;
  description: string;
  index?: boolean;
};

/** Référencement d'un média : titre et description intégrés au fichier, texte alternatif, mots-clés (PDF). */
export type MediaSeo = {
  titre: string;
  description: string;
  alt?: string;
  motsCles?: string[];
};

// Le JSON est relu avec ces types : un champ manquant dans seo/mots-cles.json devient une erreur TypeScript.
const pages: Record<string, PageSeo | undefined> = seo.pages;
const medias: Record<string, MediaSeo | undefined> = seo.medias;

/** Racine des URL absolues (canonical, Open Graph) : à passer à `metadataBase` dans app/layout.tsx. */
export const urlDuSite = new URL(process.env.NEXT_PUBLIC_SITE_URL ?? seo.urlProduction);

/** Nom commercial affiché (« Recettio »). */
export const marque = seo.marque;

/** Pages publiques à déclarer dans le sitemap (celles qui ne portent pas "index": false). */
export const pagesIndexables = Object.entries(pages)
  .filter(([, page]) => page && page.index !== false)
  .map(([chemin]) => chemin);

/** `export const metadata = metadataPour("/recettes");` — le build échoue si la page n'a pas de mot-clé. */
export function metadataPour(chemin: string): Metadata {
  const page = pages[chemin];
  if (!page) {
    throw new Error(`SEO : la page « ${chemin} » est absente de seo/mots-cles.json (lancer /devdep seo).`);
  }
  return {
    title: page.titre,
    description: page.description,
    alternates: { canonical: chemin },
    robots: page.index === false ? { index: false, follow: true } : undefined,
    openGraph: {
      title: page.titre,
      description: page.description,
      url: chemin,
      siteName: seo.marque,
      locale: "fr_FR",
      type: "website",
    },
    twitter: { card: "summary_large_image", title: page.titre, description: page.description },
  };
}

/** `<Image src="/marque/recettio-….webp" alt={altPour("public/marque/recettio-….webp")} … />` */
export function altPour(fichier: string): string {
  const media = medias[fichier];
  if (!media) {
    throw new Error(`SEO : le média « ${fichier} » est absent de seo/mots-cles.json (lancer /devdep seo).`);
  }
  return media.alt ?? media.titre;
}

/**
 * Titre et description d'une page de recette (pages dynamiques) : même règles de longueur.
 * Titre ≤ 60 caractères, description entre 70 et 160 caractères.
 */
export function metadataRecette(r: { slug: string; titre: string; description: string; origine: string; image_url: string | null; publiee: boolean }): Metadata {
  const titreBrut = `${r.titre} : recette${r.origine ? ` (${r.origine})` : ""}`;
  const titre = titreBrut.length > 48 ? `${r.titre.slice(0, 46)}… | ${seo.marque}` : `${titreBrut} | ${seo.marque}`;
  let description = `Recette ${r.titre.toLowerCase()} : ${r.description}`.trim();
  if (description.length < 70) description = `${description} Ingrédients, étapes pas à pas et liste de courses sur Recettio.`;
  if (description.length > 160) description = `${description.slice(0, 157).trimEnd()}…`;
  return {
    title: titre,
    description,
    alternates: { canonical: `/recettes/${r.slug}` },
    robots: r.publiee ? undefined : { index: false, follow: false },
    openGraph: { title: titre, description, url: `/recettes/${r.slug}`, siteName: seo.marque, locale: "fr_FR", type: "article", images: r.image_url ? [r.image_url] : undefined },
    twitter: { card: "summary_large_image", title: titre, description },
  };
}
