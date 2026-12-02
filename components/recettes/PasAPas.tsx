"use client";

// Mode pas-à-pas : une étape par écran en très grand texte, navigation Précédent / Suivant (et flèches du clavier),
// minuteurs (plusieurs peuvent tourner en même temps), bip de fin, lecture à voix haute et écran maintenu allumé.
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import Icone from "@/components/Icone";
import { formaterMinuteur } from "@/lib/format";
import type { Etape } from "@/types/base";
import styles from "./PasAPas.module.scss";

/** Propriétés : titre et slug de la recette, et ses étapes. */
type PasAPasProps = { titre: string; slug: string; etapes: Etape[] };

/** Minuteur d'une étape : durée totale, secondes restantes à l'arrêt, et heure de fin quand il tourne. */
type Minuteur = { duree: number; restant: number; finA: number | null };

/** Secondes restantes d'un minuteur à l'instant donné. */
function restantA(m: Minuteur, maintenant: number): number {
  return m.finA === null ? m.restant : Math.max(0, (m.finA - maintenant) / 1000);
}

/** Trois bips courts avec le synthétiseur du navigateur (aucun fichier son à charger). */
function bip(contexte: AudioContext | null) {
  if (!contexte) return;
  const debut = contexte.currentTime;
  for (let n = 0; n < 3; n++) {
    const t = debut + n * 0.5;
    const oscillateur = contexte.createOscillator();
    const volume = contexte.createGain();
    oscillateur.type = "sine";
    oscillateur.frequency.value = 880;
    volume.gain.setValueAtTime(0.0001, t);
    volume.gain.exponentialRampToValueAtTime(0.4, t + 0.02);
    volume.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
    oscillateur.connect(volume).connect(contexte.destination);
    oscillateur.start(t);
    oscillateur.stop(t + 0.4);
  }
}

/** Écran de cuisine pas-à-pas. */
export default function PasAPas({ titre, slug, etapes }: PasAPasProps) {
  const [index, setIndex] = useState(0);
  const [minuteurs, setMinuteurs] = useState<Record<number, Minuteur>>({});
  const [maintenant, setMaintenant] = useState(() => Date.now());
  const [annonce, setAnnonce] = useState("");
  const [voixDispo, setVoixDispo] = useState(false);
  const [lectureAuto, setLectureAuto] = useState(false);
  const [ecranAllume, setEcranAllume] = useState(false);
  const audio = useRef<AudioContext | null>(null);

  const total = etapes.length;
  const etape = etapes[index];
  const derniere = index === total - 1;

  /** Lit un texte à voix haute avec une voix française si le navigateur en propose une. */
  const lire = useCallback((texte: string) => {
    if (!("speechSynthesis" in window)) return;
    const synthese = window.speechSynthesis;
    synthese.cancel();
    const phrase = new SpeechSynthesisUtterance(texte);
    phrase.lang = "fr-FR";
    const voix = synthese.getVoices().find((v) => v.lang.toLowerCase().startsWith("fr"));
    if (voix) phrase.voice = voix;
    synthese.speak(phrase);
  }, []);

  // Fonctions du navigateur détectées après l'affichage (le serveur ne les connaît pas : pas d'écart d'hydratation).
  useEffect(() => {
    setVoixDispo("speechSynthesis" in window);
    return () => {
      if ("speechSynthesis" in window) window.speechSynthesis.cancel();
      void audio.current?.close().catch(() => undefined);
    };
  }, []);

  // Écran maintenu allumé pendant la cuisine (redemandé au retour sur l'onglet) ; sans erreur si non pris en charge.
  useEffect(() => {
    let verrou: WakeLockSentinel | null = null;
    let actif = true;
    async function demander() {
      if (!("wakeLock" in navigator) || document.visibilityState !== "visible") return;
      try {
        verrou = await navigator.wakeLock.request("screen");
        if (!actif) {
          void verrou.release().catch(() => undefined);
          return;
        }
        setEcranAllume(true);
        verrou.addEventListener("release", () => setEcranAllume(false));
      } catch {
        // Refus du navigateur (batterie faible, réglage) : le mode pas-à-pas fonctionne quand même.
      }
    }
    void demander();
    const surVisibilite = () => {
      if (document.visibilityState === "visible") void demander();
    };
    document.addEventListener("visibilitychange", surVisibilite);
    return () => {
      actif = false;
      document.removeEventListener("visibilitychange", surVisibilite);
      void verrou?.release().catch(() => undefined);
    };
  }, []);

  /** Change d'étape (bornée au début et à la fin). */
  const aller = useCallback(
    (cible: number) => {
      setIndex(Math.min(Math.max(0, cible), Math.max(0, total - 1)));
    },
    [total],
  );

  // Flèches gauche / droite du clavier (sauf pendant une saisie).
  useEffect(() => {
    function surTouche(e: KeyboardEvent) {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      const cible = e.target as HTMLElement | null;
      if (cible && ["INPUT", "TEXTAREA", "SELECT"].includes(cible.tagName)) return;
      if (e.key === "ArrowRight") aller(index + 1);
      else if (e.key === "ArrowLeft") aller(index - 1);
    }
    window.addEventListener("keydown", surTouche);
    return () => window.removeEventListener("keydown", surTouche);
  }, [aller, index]);

  // Lecture automatique de chaque nouvelle étape, si le membre l'a activée.
  useEffect(() => {
    if (lectureAuto && etape) lire(etape.texte);
  }, [index, lectureAuto, etape, lire]);

  // Horloge : tourne seulement quand au moins un minuteur est lancé.
  const enMarche = Object.values(minuteurs).some((m) => m.finA !== null);
  useEffect(() => {
    if (!enMarche) return;
    const horloge = window.setInterval(() => setMaintenant(Date.now()), 250);
    return () => window.clearInterval(horloge);
  }, [enMarche]);

  // Minuteurs arrivés à zéro : arrêt, bip, vibration et annonce pour les lecteurs d'écran.
  useEffect(() => {
    const finis = Object.entries(minuteurs).filter(([, m]) => m.finA !== null && m.finA <= maintenant).map(([n]) => Number(n));
    if (finis.length === 0) return;
    setMinuteurs((avant) => {
      const apres = { ...avant };
      for (const n of finis) {
        const m = apres[n];
        if (m) apres[n] = { ...m, restant: 0, finA: null };
      }
      return apres;
    });
    bip(audio.current);
    if ("vibrate" in navigator) navigator.vibrate([300, 150, 300]);
    setAnnonce(`Minuteur terminé : étape ${finis.map((n) => n + 1).join(", ")}.`);
  }, [maintenant, minuteurs]);

  if (!etape) {
    return (
      <div className="vide">
        <p>Cette recette n'a pas encore d'étapes.</p>
        <Link href={`/recettes/${slug}`} className="bouton">Retour à la recette</Link>
      </div>
    );
  }

  const duree = etape.minuteur_s ?? 0;
  const minuteur: Minuteur = minuteurs[index] ?? { duree, restant: duree, finA: null };
  const restant = restantA(minuteur, maintenant);
  const autres = Object.entries(minuteurs)
    .map(([n, m]) => ({ n: Number(n), m }))
    .filter(({ n, m }) => n !== index && m.finA !== null);

  /** Lance (ou reprend) le minuteur de l'étape affichée. */
  function demarrer() {
    // Le son doit être autorisé par un geste du membre : on prépare le synthétiseur maintenant.
    if (!audio.current && typeof AudioContext !== "undefined") audio.current = new AudioContext();
    void audio.current?.resume().catch(() => undefined);
    const debut = Date.now();
    const depart = minuteur.restant > 0 ? minuteur.restant : minuteur.duree;
    setMaintenant(debut);
    setMinuteurs((avant) => ({ ...avant, [index]: { duree: minuteur.duree, restant: depart, finA: debut + depart * 1000 } }));
    setAnnonce(`Minuteur lancé : ${formaterMinuteur(depart)}.`);
  }

  /** Met en pause le minuteur de l'étape affichée. */
  function pause() {
    const reste = restantA(minuteur, Date.now());
    setMinuteurs((avant) => ({ ...avant, [index]: { ...minuteur, restant: reste, finA: null } }));
    setAnnonce(`Minuteur en pause : il reste ${formaterMinuteur(Math.ceil(reste))}.`);
  }

  /** Remet le minuteur de l'étape affichée à sa durée de départ. */
  function reinitialiser() {
    setMinuteurs((avant) => {
      const apres = { ...avant };
      delete apres[index];
      return apres;
    });
    setAnnonce("Minuteur remis à zéro.");
  }

  return (
    <div className={styles.pasAPas}>
      <div className={styles.haut}>
        <Link href={`/recettes/${slug}`} className="bouton petit bouton-secondaire"><Icone nom="retour" />Quitter</Link>
        <div className={styles.outils}>
          {voixDispo && (
            <>
              <button type="button" className="bouton petit bouton-secondaire" onClick={() => lire(etape.texte)}>
                <Icone nom="son" />Lire l'étape
              </button>
              <button type="button" className="bouton petit bouton-secondaire" aria-pressed={lectureAuto} onClick={() => setLectureAuto((v) => !v)}>
                Lecture automatique
              </button>
            </>
          )}
        </div>
      </div>

      <div className={styles.progression}>
        <h1 className={styles.titre}>{titre}</h1>
        <p className={styles.compteur}>Étape {index + 1} sur {total}</p>
        <progress max={total} value={index + 1} aria-label={`Progression : étape ${index + 1} sur ${total}`} />
      </div>

      <section className={styles.etape} aria-live="polite" aria-atomic="true">
        <p className={styles.texte}>{etape.texte}</p>
      </section>

      {duree > 0 && (
        <div className={`tuile nuit ${styles.minuteur}`}>
          <p className={styles.chrono} aria-hidden="true">
            <Icone nom="minuteur" />
            {formaterMinuteur(Math.ceil(restant))}
          </p>
          <p className="visuellement-cache">Minuteur de {formaterMinuteur(duree)}</p>
          <div className={styles.boutonsMinuteur}>
            {minuteur.finA === null ? (
              <button type="button" className="bouton mangue" onClick={demarrer}>
                <Icone nom="lecture" />{minuteur.restant > 0 && minuteur.restant < minuteur.duree ? "Reprendre" : "Démarrer"}
              </button>
            ) : (
              <button type="button" className="bouton mangue" onClick={pause}>Pause</button>
            )}
            <button type="button" className="bouton blanc" onClick={reinitialiser} disabled={minuteurs[index] === undefined}>
              Réinitialiser
            </button>
          </div>
        </div>
      )}

      {autres.length > 0 && (
        <div className={styles.autres}>
          <p className="texte-doux">Autres minuteurs en cours :</p>
          <ul className="puces">
            {autres.map(({ n, m }) => (
              <li key={n}>
                <button type="button" className="puce" onClick={() => aller(n)}>
                  <Icone nom="minuteur" taille={18} />Étape {n + 1} · {formaterMinuteur(Math.ceil(restantA(m, maintenant)))}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <p className="visuellement-cache" aria-live="assertive">{annonce}</p>

      <nav className={styles.navigation} aria-label="Étapes">
        <button type="button" className="bouton bouton-secondaire" onClick={() => aller(index - 1)} disabled={index === 0}>
          <Icone nom="retour" />Précédent
        </button>
        {derniere ? (
          <Link href={`/recettes/${slug}`} className="bouton succes"><Icone nom="coche" />Bon appétit !</Link>
        ) : (
          <button type="button" className="bouton" onClick={() => aller(index + 1)}>
            Suivant<Icone nom="fleche-droite" />
          </button>
        )}
      </nav>

      <p className={`texte-doux ${styles.aide}`}>
        Astuce : flèches gauche et droite du clavier pour changer d'étape.
        {ecranAllume && " L'écran reste allumé pendant que tu cuisines."}
      </p>
    </div>
  );
}
