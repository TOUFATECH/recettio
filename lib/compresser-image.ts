/**
 * Compression des images importées par les visiteurs, dans le navigateur, AVANT l'envoi.
 * Sans librairie (createImageBitmap + canvas) : rien n'est chargé depuis un autre site.
 * Réglages visuellement sans perte : WebP qualité 0,9 et dimensions limitées à 2560 px.
 * Les données EXIF (position GPS, appareil) disparaissent au passage, ce qui protège la vie privée.
 */

export type OptionsCompression = {
  /** Largeur maximale en pixels (2 fois l'affichage le plus large). */
  largeurMax?: number;
  /** Hauteur maximale en pixels. */
  hauteurMax?: number;
  /** Qualité de 0 à 1 ; 0,9 est visuellement sans perte. */
  qualite?: number;
  /** Nom SEO sans extension, ex. "toufatech-photo-client" ; sinon dérivé du nom d'origine. */
  nom?: string;
};

/** Ce que renvoie compresserImage : le fichier à envoyer, les poids avant et après, et les dimensions. */
export type ResultatCompression = {
  fichier: File;
  avant: number;
  apres: number;
  largeur: number;
  hauteur: number;
  /** false quand le fichier d'origine est renvoyé tel quel (déjà optimal, vectoriel, animé ou non lisible). */
  compresse: boolean;
};

/** Vectoriel (SVG) ou animé (GIF) : une conversion en image fixe ferait perdre de la qualité ou l'animation. */
const TELS_QUELS = new Set(["image/svg+xml", "image/gif"]);

/** Nom de fichier propre : sans accent, en minuscules, mots séparés par des tirets. */
const versSlug = (texte: string): string =>
  texte
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || "image";

/** Surface de dessin : OffscreenCanvas si le navigateur le permet, sinon un <canvas> classique. */
type Toile = HTMLCanvasElement | OffscreenCanvas;

/** Crée une surface de dessin aux dimensions finales de l'image. */
function creerToile(largeur: number, hauteur: number): Toile {
  if (typeof OffscreenCanvas !== "undefined") return new OffscreenCanvas(largeur, hauteur);
  const toile = document.createElement("canvas");
  toile.width = largeur;
  toile.height = hauteur;
  return toile;
}

/** Encode la surface dans le format demandé ; renvoie null si le navigateur échoue. */
function encoder(toile: Toile, type: string, qualite: number): Promise<Blob | null> {
  if ("convertToBlob" in toile) return toile.convertToBlob({ type, quality: qualite }).catch(() => null);
  return new Promise((resolve) => toile.toBlob(resolve, type, qualite));
}

/**
 * Compresse une image choisie par le visiteur, avant l'envoi au serveur.
 * Renvoie le fichier d'origine quand la compression n'apporterait rien (voir « compresse »).
 */
export async function compresserImage(
  fichier: File,
  { largeurMax = 2560, hauteurMax = 2560, qualite = 0.9, nom }: OptionsCompression = {},
): Promise<ResultatCompression> {
  if (!fichier.type.startsWith("image/")) throw new Error("Ce fichier n'est pas une image.");
  // Résultat « fichier inchangé », utilisé dans tous les cas où l'on renonce à compresser.
  const telQuel = (largeur = 0, hauteur = 0): ResultatCompression => ({
    fichier, avant: fichier.size, apres: fichier.size, largeur, hauteur, compresse: false,
  });
  if (TELS_QUELS.has(fichier.type)) return telQuel();

  let image: ImageBitmap;
  try {
    image = await createImageBitmap(fichier, { imageOrientation: "from-image" }); // photo redressée
  } catch {
    return telQuel(); // format non lu par ce navigateur (HEIC sous Chrome, par exemple) : le serveur décidera
  }
  // Réduction proportionnelle seulement si l'image dépasse les dimensions maximales (jamais d'agrandissement).
  const echelle = Math.min(1, largeurMax / image.width, hauteurMax / image.height);
  const largeur = Math.round(image.width * echelle);
  const hauteur = Math.round(image.height * echelle);

  const toile = creerToile(largeur, hauteur);
  const contexte = toile.getContext("2d") as CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D | null;
  if (!contexte) {
    image.close();
    return telQuel(image.width, image.height);
  }
  contexte.imageSmoothingEnabled = true;
  contexte.imageSmoothingQuality = "high";
  contexte.drawImage(image, 0, 0, largeur, hauteur);
  image.close();

  // WebP : plus léger que JPEG à qualité égale, et garde la transparence.
  let blob = await encoder(toile, "image/webp", qualite);
  if (!blob || blob.type !== "image/webp") {
    // Navigateur sans encodeur WebP : JPEG pour les photos ; une image transparente reste en PNG d'origine.
    if (fichier.type === "image/png" && echelle === 1) return telQuel(largeur, hauteur);
    blob = await encoder(toile, fichier.type === "image/png" ? "image/png" : "image/jpeg", qualite);
  }
  if (!blob) return telQuel(largeur, hauteur);
  // Jamais plus lourd que l'original quand rien n'a été réduit.
  if (echelle === 1 && blob.size >= fichier.size) return telQuel(largeur, hauteur);

  // Nom final : nom SEO fourni, ou nom d'origine nettoyé, avec l'extension du format réellement produit.
  const extension = blob.type === "image/webp" ? "webp" : blob.type === "image/png" ? "png" : "jpg";
  const base = nom ?? versSlug(fichier.name.replace(/\.[^.]+$/, ""));
  return {
    fichier: new File([blob], `${versSlug(base)}.${extension}`, { type: blob.type, lastModified: Date.now() }),
    avant: fichier.size,
    apres: blob.size,
    largeur,
    hauteur,
    compresse: true,
  };
}
