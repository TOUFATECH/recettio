/**
 * POST /api/analyser-photo : reconnaît les produits sur 1 à 5 photos, puis les rattache au catalogue d'ingrédients.
 * Les photos restent en mémoire le temps de l'analyse : elles ne sont JAMAIS enregistrées (ni disque, ni Storage).
 */
import { NextResponse, type NextRequest } from "next/server";
import { analyserPhotos, iaDisponible } from "@/lib/ia";
import { adresseIp, reserverAnalyseAnonyme, LIMITE_PHOTOS_ANONYME } from "@/lib/limite-anonyme";
import { clientServeur } from "@/lib/supabase/serveur";
import type { IngredientResolu } from "@/types/base";

/** Le SDK d'IA et la lecture des fichiers demandent Node.js (pas l'environnement « edge »). */
export const runtime = "nodejs";

/** Réponse jamais mise en cache : chaque analyse est propre au visiteur. */
export const dynamic = "force-dynamic";

/** Nombre maximal de photos par envoi. */
const MAX_PHOTOS = 5;

/** Poids maximal d'une photo (après compression dans le navigateur, une photo pèse bien moins). */
const MAX_OCTETS = 4 * 1024 * 1024;

/** Produit renvoyé au navigateur : nom reconnu, correspondance dans le catalogue, quantité et certitude. */
type ProduitAnalyse = {
  nom: string;
  nomCatalogue: string | null;
  ingredientId: number | null;
  quantite: number | null;
  unite: string;
  confiance: number;
};

/** Réponse d'erreur en JSON, avec un message français lisible. */
function erreur(message: string, statut: number): NextResponse {
  return NextResponse.json({ erreur: message }, { status: statut, headers: { "Cache-Control": "no-store" } });
}

/**
 * Format réel d'une image d'après ses premiers octets (« signature »), indépendamment du nom ou du type annoncé.
 * Renvoie null si ce n'est ni du JPEG, ni du PNG, ni du WebP.
 */
function formatImage(o: Uint8Array): "image/jpeg" | "image/png" | "image/webp" | null {
  if (o.length >= 3 && o[0] === 0xff && o[1] === 0xd8 && o[2] === 0xff) return "image/jpeg";
  const png = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (o.length >= 8 && png.every((octet, i) => o[i] === octet)) return "image/png";
  // WebP : « RIFF » (octets 0-3), taille, puis « WEBP » (octets 8-11)
  const texte = (debut: number, fin: number) => String.fromCharCode(...o.subarray(debut, fin));
  if (o.length >= 12 && texte(0, 4) === "RIFF" && texte(8, 12) === "WEBP") return "image/webp";
  return null;
}

/** Analyse les photos envoyées (multipart/form-data, champ « photos »). */
export async function POST(requete: NextRequest): Promise<NextResponse> {
  if (!iaDisponible()) {
    return erreur("La reconnaissance photo n'est pas encore activée : écris tes produits", 503);
  }

  // Refus rapide des envois manifestement trop lourds, avant même de lire le corps.
  const longueur = Number(requete.headers.get("content-length") ?? 0);
  if (longueur > MAX_PHOTOS * MAX_OCTETS + 64 * 1024) {
    return erreur("Les photos sont trop lourdes : 4 Mo au plus par photo.", 413);
  }

  let formulaire: FormData;
  try {
    formulaire = await requete.formData();
  } catch {
    return erreur("Envoi illisible : choisis à nouveau tes photos.", 400);
  }

  const fichiers = formulaire.getAll("photos").filter((v): v is File => typeof v !== "string");
  if (fichiers.length === 0) return erreur("Ajoute au moins une photo de tes produits.", 400);
  if (fichiers.length > MAX_PHOTOS) return erreur(`${MAX_PHOTOS} photos au plus à la fois.`, 400);

  // Lecture et vérification de chaque photo : taille, puis format réel par signature binaire.
  const images: { octets: Uint8Array; type: string }[] = [];
  for (const fichier of fichiers) {
    if (fichier.size === 0) return erreur("Une des photos est vide.", 400);
    if (fichier.size > MAX_OCTETS) return erreur("Une des photos dépasse 4 Mo : réduis-la ou prends-en une autre.", 413);
    const octets = new Uint8Array(await fichier.arrayBuffer());
    const type = formatImage(octets);
    if (!type) return erreur("Format non accepté : envoie des photos JPEG, PNG ou WebP.", 415);
    images.push({ octets, type });
  }

  // Quota : par membre (en base, sous RLS) ou par adresse IP pour les visiteurs anonymes.
  const supabase = await clientServeur();
  const { data: auth } = await supabase.auth.getUser();
  if (auth.user) {
    const max = Number(process.env.IA_QUOTA_PHOTO ?? 30);
    const { data: permis, error } = await supabase.rpc("reserver_ia", { p_type: "photo", p_max: Number.isFinite(max) ? max : 30 });
    if (error) return erreur("Impossible de vérifier ton quota d'analyses. Réessaie.", 500);
    if (permis !== true) return erreur("Tu as atteint ton nombre d'analyses photo pour aujourd'hui. Écris tes produits ou reviens demain.", 429);
  } else if (!reserverAnalyseAnonyme(adresseIp(requete.headers))) {
    return erreur(
      `Sans compte, ${LIMITE_PHOTOS_ANONYME} analyses photo par jour sont possibles. Crée un compte gratuit ou écris tes produits.`,
      429,
    );
  }

  let reconnus;
  try {
    reconnus = await analyserPhotos(images);
  } catch (e) {
    const message = e instanceof Error ? e.message : "L'analyse a échoué. Réessaie.";
    return erreur(message, 502);
  } finally {
    // Les octets ne sont gardés nulle part : on vide la liste pour libérer la mémoire au plus tôt.
    images.length = 0;
  }

  if (reconnus.produits.length === 0) {
    return NextResponse.json({ produits: [] satisfies ProduitAnalyse[] }, { headers: { "Cache-Control": "no-store" } });
  }

  // Rattachement au catalogue : chaque nom reconnu reçoit l'ingrédient correspondant, s'il existe.
  const { data: resolus } = await supabase.rpc("resoudre_ingredients", { p_noms: reconnus.produits.map((p) => p.nom) });
  const parNom = new Map<string, IngredientResolu>();
  for (const r of (resolus ?? []) as IngredientResolu[]) parNom.set(r.saisi, r);

  const produits: ProduitAnalyse[] = reconnus.produits.map((p) => {
    const r = parNom.get(p.nom);
    return {
      nom: p.nom,
      nomCatalogue: r?.nom ?? null,
      ingredientId: r?.ingredient_id ?? null,
      quantite: p.quantite,
      unite: p.unite,
      confiance: p.confiance,
    };
  });
  return NextResponse.json({ produits }, { headers: { "Cache-Control": "no-store" } });
}
