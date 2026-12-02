"use client";

// Onglet « Photo » : prise de vue ou galerie (5 photos au plus), compression dans le navigateur, aperçus,
// puis envoi à /api/analyser-photo. Les produits reconnus sont remontés à la page par onReconnus.
import Image from "next/image";
import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { z } from "zod";
import Icone from "@/components/Icone";
import { compresserImage } from "@/lib/compresser-image";
import type { ProduitSaisi } from "./produits";
import styles from "./cuisiner.module.scss";

/** Nombre maximal de photos analysées ensemble. */
const MAX_PHOTOS = 5;

/** Poids maximal accepté par le serveur pour une photo. */
const MAX_OCTETS = 4 * 1024 * 1024;

/** Formats acceptés par le serveur (vérifiés là-bas par signature binaire). */
const FORMATS = new Set(["image/jpeg", "image/png", "image/webp"]);

/** Photo choisie : fichier compressé et adresse locale de son aperçu (blob:, jamais envoyée ailleurs). */
type Photo = { id: string; fichier: File; apercu: string };

/** Réponse attendue de /api/analyser-photo, vérifiée avant usage. */
const SchemaReponse = z.object({
  produits: z.array(
    z.object({
      nom: z.string(),
      nomCatalogue: z.string().nullable(),
      ingredientId: z.number().nullable(),
      quantite: z.number().nullable(),
      unite: z.string(),
      confiance: z.number(),
    }),
  ),
});

/** Réponse d'erreur de l'API : un message en français. */
const SchemaErreur = z.object({ erreur: z.string() });

/** État du composant : au repos, en compression des photos, ou en analyse par l'IA. */
type Etat = "repos" | "compression" | "analyse";

/** Message affiché sous les boutons (zone aria-live). */
type Message = { type: "ok" | "erreur"; texte: string } | null;

/** Onglet Photo. */
export default function ModePhoto({
  onReconnus,
  onPasserTexte,
}: {
  onReconnus: (produits: ProduitSaisi[]) => void;
  onPasserTexte: () => void;
}) {
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [etat, setEtat] = useState<Etat>("repos");
  const [message, setMessage] = useState<Message>(null);
  const [indisponible, setIndisponible] = useState(false);
  // Copie des photos pour libérer les adresses blob: quand la page est quittée.
  const enCours = useRef<Photo[]>([]);
  useEffect(() => {
    enCours.current = photos;
  }, [photos]);
  useEffect(() => () => enCours.current.forEach((p) => URL.revokeObjectURL(p.apercu)), []);

  /** Photos choisies (appareil ou galerie) : compression puis ajout aux aperçus. */
  const auChoix = async (e: ChangeEvent<HTMLInputElement>) => {
    const choisis = Array.from(e.target.files ?? []);
    e.target.value = ""; // permet de choisir à nouveau la même photo
    if (choisis.length === 0) return;
    const place = MAX_PHOTOS - photos.length;
    if (place <= 0) {
      setMessage({ type: "erreur", texte: `${MAX_PHOTOS} photos au plus : retires-en une pour en ajouter une autre.` });
      return;
    }
    setEtat("compression");
    setMessage(null);
    const nouvelles: Photo[] = [];
    let refusees = 0;
    for (const fichier of choisis.slice(0, place)) {
      try {
        const { fichier: compresse } = await compresserImage(fichier, { nom: "recettio-photo-produits", largeurMax: 1600, hauteurMax: 1600 });
        if (!FORMATS.has(compresse.type) || compresse.size > MAX_OCTETS) {
          refusees += 1;
          continue;
        }
        nouvelles.push({ id: crypto.randomUUID(), fichier: compresse, apercu: URL.createObjectURL(compresse) });
      } catch {
        refusees += 1;
      }
    }
    setPhotos((avant) => [...avant, ...nouvelles]);
    setEtat("repos");
    if (refusees > 0) {
      setMessage({ type: "erreur", texte: `${refusees} fichier${refusees > 1 ? "s" : ""} refusé${refusees > 1 ? "s" : ""} : envoie des photos JPEG, PNG ou WebP de 4 Mo au plus.` });
    } else if (choisis.length > place) {
      setMessage({ type: "erreur", texte: `Seules ${place} photo${place > 1 ? "s ont" : " a"} été ajoutée${place > 1 ? "s" : ""} : ${MAX_PHOTOS} au plus.` });
    }
  };

  /** Retire une photo des aperçus et libère son adresse locale. */
  const retirer = (id: string) => {
    setPhotos((avant) => {
      const cible = avant.find((p) => p.id === id);
      if (cible) URL.revokeObjectURL(cible.apercu);
      return avant.filter((p) => p.id !== id);
    });
  };

  /** Envoie les photos au serveur et remonte les produits reconnus. */
  const analyser = async () => {
    if (photos.length === 0) return;
    setEtat("analyse");
    setMessage(null);
    const corps = new FormData();
    for (const p of photos) corps.append("photos", p.fichier, p.fichier.name);
    try {
      const reponse = await fetch("/api/analyser-photo", { method: "POST", body: corps });
      const json: unknown = await reponse.json().catch(() => null);
      if (!reponse.ok) {
        const lu = SchemaErreur.safeParse(json);
        if (reponse.status === 503) setIndisponible(true);
        setMessage({ type: "erreur", texte: lu.success ? lu.data.erreur : "L'analyse a échoué. Réessaie dans un instant." });
        return;
      }
      const lu = SchemaReponse.safeParse(json);
      if (!lu.success) {
        setMessage({ type: "erreur", texte: "Réponse inattendue du serveur. Réessaie." });
        return;
      }
      const produits = lu.data.produits.map(
        (p): ProduitSaisi => ({ nom: p.nomCatalogue ?? p.nom, quantite: p.quantite, unite: p.unite, aConfirmer: p.confiance < 0.7 }),
      );
      onReconnus(produits);
      // Analyse terminée : les photos sont retirées de la page aussi.
      photos.forEach((p) => URL.revokeObjectURL(p.apercu));
      setPhotos([]);
      setMessage(
        produits.length > 0
          ? { type: "ok", texte: `${produits.length} produit${produits.length > 1 ? "s reconnus" : " reconnu"}. Vérifie la liste ci-dessous.` }
          : { type: "erreur", texte: "Aucun aliment reconnu : essaie une photo plus nette et bien éclairée, ou écris tes produits." },
      );
    } catch {
      setMessage({ type: "erreur", texte: "Connexion impossible. Vérifie ton réseau et réessaie." });
    } finally {
      setEtat("repos");
    }
  };

  const occupe = etat !== "repos";
  const bloque = occupe || photos.length >= MAX_PHOTOS;

  return (
    <div className={styles.photo}>
      <div className={styles.boutonsPhoto}>
        {/* Le champ fichier est caché visuellement mais reste atteignable au clavier : l'étiquette sert de bouton. */}
        <label className={`bouton corail large ${styles.boutonFichier} ${bloque ? styles.inactif : ""}`}>
          <Icone nom="photo" />
          Prendre une photo
          <input
            type="file"
            accept="image/*"
            capture="environment"
            multiple
            className="visuellement-cache"
            onChange={auChoix}
            disabled={bloque}
          />
        </label>
        <label className={`bouton blanc large ${styles.boutonFichier} ${bloque ? styles.inactif : ""}`}>
          <Icone nom="plus" />
          Choisir dans la galerie
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,image/*"
            multiple
            className="visuellement-cache"
            onChange={auChoix}
            disabled={bloque}
          />
        </label>
      </div>
      <p className={`texte-doux ${styles.discret}`}>
        <Icone nom="feuille" taille={16} />
        Tes photos sont analysées puis supprimées, jamais enregistrées.
      </p>

      {photos.length > 0 && (
        <>
          <ul className={styles.apercus} aria-label={`Photos choisies (${photos.length} sur ${MAX_PHOTOS})`}>
            {photos.map((p, i) => (
              <li key={p.id} className={styles.apercu}>
                <Image src={p.apercu} alt={`Photo ${i + 1} de tes produits`} fill sizes="120px" unoptimized />
                <button type="button" className="bouton-icone" onClick={() => retirer(p.id)} disabled={occupe} aria-label={`Retirer la photo ${i + 1}`}>
                  <Icone nom="croix" />
                </button>
              </li>
            ))}
          </ul>
          <button type="button" className="bouton corail large" onClick={analyser} disabled={occupe} aria-describedby="etat-photo">
            <Icone nom="etincelles" />
            {etat === "analyse" ? "Analyse en cours…" : `Reconnaître mes produits (${photos.length} photo${photos.length > 1 ? "s" : ""})`}
          </button>
        </>
      )}

      <div id="etat-photo" aria-live="polite" className={styles.etat}>
        {etat === "compression" && <p className="texte-doux">Préparation des photos…</p>}
        {etat === "analyse" && (
          <p className={styles.chargement}>
            <span className={styles.rond} aria-hidden="true" />
            L'IA regarde tes photos, quelques secondes…
          </p>
        )}
        {message && <p className={`message ${message.type}`}>{message.texte}</p>}
        {indisponible && (
          <button type="button" className="bouton petit" onClick={onPasserTexte}>
            <Icone nom="crayon" />Écrire mes produits
          </button>
        )}
      </div>
    </div>
  );
}
