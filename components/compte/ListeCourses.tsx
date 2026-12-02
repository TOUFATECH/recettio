"use client";

// Liste de courses interactive : cases à cocher instantanées (useOptimistic), produits cochés repliés,
// ajout manuel, partage WhatsApp, copie dans le presse-papiers, rangement dans le stock et commande.
import Link from "next/link";
import { useOptimistic, useRef, useState, useTransition, type FormEvent } from "react";
import Icone from "@/components/Icone";
import { formaterQuantite } from "@/lib/format";
import { ajouterCourse, cocherCourse, rangerCochesDansStock, retirerCoches, supprimerCourse } from "@/app/courses/actions";
import type { LigneCourses } from "@/types/base";
import styles from "./courses.module.scss";

/** Ligne affichée : produit + recette d'origine éventuelle (lien). */
export type LigneCoursesAffichee = Pick<LigneCourses, "id" | "nom" | "quantite" | "unite" | "coche"> & {
  recette: { slug: string; titre: string } | null;
};

/** Changements appliqués tout de suite à l'écran, en attendant le serveur. */
type Changement =
  | { type: "cocher"; id: number; coche: boolean }
  | { type: "supprimer"; id: number }
  | { type: "ajouter"; ligne: LigneCoursesAffichee }
  | { type: "retirer-coches" };

/** Résultat renvoyé par les actions serveur. */
type Resultat = { ok: true; message: string } | { ok: false; erreur: string };

/** « Tomates · 500 g » : nom et quantité lisibles. */
function libelleLigne(l: Pick<LigneCourses, "nom" | "quantite" | "unite">): string {
  const quantite = l.quantite === null ? l.unite : formaterQuantite(Number(l.quantite), l.unite);
  return quantite ? `${l.nom} · ${quantite}` : l.nom;
}

/** Texte de la liste pour WhatsApp et le presse-papiers (produits encore à acheter). */
function texteListe(lignes: LigneCoursesAffichee[]): string {
  return ["Ma liste de courses Recettio :", ...lignes.map((l) => `- ${libelleLigne(l)}`)].join("\n");
}

/** Liste de courses complète ; tout est utilisable au clavier (vraies cases et vrais boutons). */
export default function ListeCourses({ lignes }: { lignes: LigneCoursesAffichee[] }) {
  const [message, setMessage] = useState<{ ok: boolean; texte: string } | null>(null);
  const [enCours, demarrer] = useTransition();
  const formulaire = useRef<HTMLFormElement>(null);
  const [affichees, appliquer] = useOptimistic(lignes, (liste: LigneCoursesAffichee[], c: Changement) => {
    switch (c.type) {
      case "cocher":
        return liste.map((l) => (l.id === c.id ? { ...l, coche: c.coche } : l));
      case "supprimer":
        return liste.filter((l) => l.id !== c.id);
      case "ajouter":
        return [...liste, c.ligne];
      case "retirer-coches":
        return liste.filter((l) => !l.coche);
    }
  });

  /** Met l'écran à jour, appelle le serveur, puis annonce le résultat (aria-live). */
  const executer = (changement: Changement, action: () => Promise<Resultat>, annoncer = true) => {
    demarrer(async () => {
      appliquer(changement);
      const r = await action();
      if (!r.ok) setMessage({ ok: false, texte: r.erreur });
      else if (annoncer) setMessage({ ok: true, texte: r.message });
    });
  };

  /** Ajout manuel : nom, quantité facultative (virgule acceptée), unité. */
  const ajouter = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const donnees = new FormData(e.currentTarget);
    const nom = String(donnees.get("nom") ?? "").trim();
    const texteQuantite = String(donnees.get("quantite") ?? "").trim().replace(",", ".");
    const quantite = texteQuantite === "" ? null : Number(texteQuantite);
    const unite = String(donnees.get("unite") ?? "").trim();
    if (!nom) return setMessage({ ok: false, texte: "Écris le nom du produit." });
    if (quantite !== null && !(quantite > 0)) return setMessage({ ok: false, texte: "La quantité doit être un nombre positif (ex. 2 ou 1,5)." });
    formulaire.current?.reset();
    // Identifiant provisoire négatif : remplacé par le vrai à l'actualisation de la page.
    const provisoire: LigneCoursesAffichee = { id: -Date.now(), nom, quantite, unite, coche: false, recette: null };
    executer({ type: "ajouter", ligne: provisoire }, () => ajouterCourse({ nom, quantite, unite }));
  };

  const aAcheter = affichees.filter((l) => !l.coche);
  const coches = affichees.filter((l) => l.coche);

  /** Copie la liste dans le presse-papiers (message lu par les lecteurs d'écran). */
  const copier = async () => {
    try {
      await navigator.clipboard.writeText(texteListe(aAcheter));
      setMessage({ ok: true, texte: "Liste copiée : colle-la où tu veux." });
    } catch {
      setMessage({ ok: false, texte: "La copie n'a pas fonctionné sur cet appareil. Utilise le bouton WhatsApp." });
    }
  };

  /** Une ligne de la liste : case à cocher (toute la ligne est cliquable), recette d'origine, suppression. */
  const ligne = (l: LigneCoursesAffichee) => (
    <li key={l.id} className={l.coche ? styles.coche : undefined}>
      <label className={styles.case}>
        <input
          type="checkbox"
          checked={l.coche}
          disabled={l.id < 0}
          onChange={(e) => executer({ type: "cocher", id: l.id, coche: e.target.checked }, () => cocherCourse(l.id, e.target.checked), false)}
        />
        <span>{libelleLigne(l)}</span>
      </label>
      {l.recette && (
        <Link href={`/recettes/${l.recette.slug}`} className={styles.recette}>
          pour {l.recette.titre}
        </Link>
      )}
      <button type="button" className={`bouton-icone ${styles.supprimer}`} disabled={l.id < 0} onClick={() => executer({ type: "supprimer", id: l.id }, () => supprimerCourse(l.id))}>
        <Icone nom="croix" libelle={`Retirer ${l.nom} de la liste`} />
      </button>
    </li>
  );

  return (
    <div className={styles.grille}>
      <section className={`tuile nuit ${styles.liste}`} aria-labelledby="titre-ta-liste" aria-busy={enCours}>
        <h2 id="titre-ta-liste" className="ligne">
          <Icone nom="panier" />Ta liste <span className={styles.compteur}>À acheter ({aAcheter.length})</span>
        </h2>
        {aAcheter.length === 0 ? (
          <p>{coches.length > 0 ? "Tout est dans le panier, bravo !" : "Ta liste est vide. Choisis une recette : les produits qui te manquent s'ajoutent ici."}</p>
        ) : (
          <ul className={styles.produits}>{aAcheter.map(ligne)}</ul>
        )}

        {coches.length > 0 && (
          <details className={styles.panier}>
            <summary>Dans le panier ({coches.length})</summary>
            <ul className={styles.produits}>{coches.map(ligne)}</ul>
            <div className={styles.actionsCoches}>
              <button type="button" className="bouton mangue petit" onClick={() => executer({ type: "retirer-coches" }, rangerCochesDansStock)}>
                <Icone nom="boite" />Ranger les cochés dans mon stock
              </button>
              <button type="button" className="bouton blanc petit" onClick={() => executer({ type: "retirer-coches" }, retirerCoches)}>
                <Icone nom="poubelle" />Retirer les produits cochés
              </button>
            </div>
          </details>
        )}
      </section>

      <div className={styles.cote}>
        <div aria-live="polite" role="status">
          {message && <p className={`message ${message.ok ? "ok" : "erreur"}`}>{message.texte}</p>}
        </div>

        {aAcheter.length > 0 && (
          <section className={`tuile ${styles.partage}`} aria-labelledby="titre-partager">
            <h2 id="titre-partager">Partager ou commander</h2>
            <a href={`https://wa.me/?text=${encodeURIComponent(texteListe(aAcheter))}`} className="bouton succes large" target="_blank" rel="noopener noreferrer">
              <Icone nom="whatsapp" />Envoyer sur WhatsApp<span className="visuellement-cache"> (nouvel onglet)</span>
            </a>
            <button type="button" className="bouton bouton-secondaire large" onClick={copier}>
              <Icone nom="partage" />Copier la liste
            </button>
            <Link href="/commandes/nouvelle" className="bouton corail large">
              <Icone nom="camion" />Commander
            </Link>
          </section>
        )}

        <section className="tuile" aria-labelledby="titre-ajout-courses">
          <h2 id="titre-ajout-courses">Ajouter un produit</h2>
          <form ref={formulaire} onSubmit={ajouter} className={styles.ajout}>
            <div className="champ">
              <label htmlFor="courses-nom">Produit</label>
              <input id="courses-nom" name="nom" type="text" autoComplete="off" required maxLength={80} placeholder="Ex. oignons" />
            </div>
            <div className={styles.deuxChamps}>
              <div className="champ">
                <label htmlFor="courses-quantite">Quantité</label>
                <input id="courses-quantite" name="quantite" type="text" inputMode="decimal" autoComplete="off" pattern="[0-9]+([.,][0-9]+)?" placeholder="Ex. 3" />
              </div>
              <div className="champ">
                <label htmlFor="courses-unite">Unité</label>
                <input id="courses-unite" name="unite" type="text" autoComplete="off" maxLength={20} placeholder="Ex. kg" />
              </div>
            </div>
            <button type="submit" className="bouton large"><Icone nom="plus" />Ajouter à la liste</button>
          </form>
        </section>
      </div>
    </div>
  );
}
