"use client";

// Liste des produits du visiteur (puces supprimables, « à confirmer » si reconnues avec doute) et champ d'ajout
// avec suggestions du catalogue (<datalist>) : Entrée ou virgule ajoute le produit.
import { useId, useState, type ChangeEvent, type KeyboardEvent } from "react";
import Icone from "@/components/Icone";
import { MAX_PRODUITS, type ProduitSaisi } from "./produits";
import styles from "./cuisiner.module.scss";

/** Puces des produits ; onRetirer et onConfirmer reçoivent le nom du produit. */
export function PucesProduits({
  produits,
  onRetirer,
  onConfirmer,
}: {
  produits: ProduitSaisi[];
  onRetirer: (nom: string) => void;
  onConfirmer: (nom: string) => void;
}) {
  if (produits.length === 0) return null;
  const aConfirmer = produits.filter((p) => p.aConfirmer).length;
  return (
    <div className={styles.produits}>
      <h2 className={styles.sousTitre}>
        Mes produits <span className="texte-doux">({produits.length})</span>
      </h2>
      {aConfirmer > 0 && (
        <p className="texte-doux">
          {aConfirmer === 1 ? "Un produit est" : `${aConfirmer} produits sont`} à confirmer : l'IA n'en était pas sûre.
          Garde-les ou retire-les.
        </p>
      )}
      <ul className="puces" aria-label="Produits retenus">
        {produits.map((p) => (
          <li key={p.nom} className={`puce ${p.aConfirmer ? styles.aConfirmer : ""}`}>
            <span>{p.nom}</span>
            {p.aConfirmer && (
              <>
                <span className={styles.mention}>à confirmer</span>
                <button type="button" onClick={() => onConfirmer(p.nom)} aria-label={`Confirmer ${p.nom}`} title="Confirmer">
                  <Icone nom="coche" taille={18} />
                </button>
              </>
            )}
            <button type="button" onClick={() => onRetirer(p.nom)} aria-label={`Retirer ${p.nom}`} title="Retirer">
              <Icone nom="croix" taille={18} />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Champ d'ajout de produits ; onAjouter reçoit un ou plusieurs noms (collage « tomate, oignon »). */
export function SaisieProduit({
  catalogue,
  onAjouter,
  nombre,
  libelle = "Ajoute un produit",
}: {
  catalogue: string[];
  onAjouter: (noms: string[]) => void;
  nombre: number;
  libelle?: string;
}) {
  const [valeur, setValeur] = useState("");
  const id = useId();
  const plein = nombre >= MAX_PRODUITS;

  /** Ajoute le texte saisi (s'il n'est pas vide) puis vide le champ. */
  const valider = (texte: string) => {
    const noms = texte.split(",").map((n) => n.trim()).filter(Boolean);
    if (noms.length) onAjouter(noms);
    setValeur("");
  };

  /** Entrée ou virgule : ajout immédiat (sans envoyer le formulaire principal). */
  const auClavier = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      valider(valeur);
    }
  };

  /** Collage d'une liste « tomate, oignon, riz » : tout ce qui précède la dernière virgule est ajouté. */
  const auChangement = (e: ChangeEvent<HTMLInputElement>) => {
    const texte = e.target.value;
    const coupure = texte.lastIndexOf(",");
    if (coupure >= 0) {
      onAjouter(texte.slice(0, coupure).split(",").map((n) => n.trim()).filter(Boolean));
      setValeur(texte.slice(coupure + 1).trimStart());
    } else {
      setValeur(texte);
    }
  };

  return (
    <div className={styles.saisie}>
      {/* div.champ (et non label) : le bouton « Ajouter » ne peut pas se trouver dans une étiquette */}
      <div className="champ">
        <label htmlFor={`${id}-champ`}>{libelle}</label>
        <div className={styles.saisieLigne}>
          <input
            id={`${id}-champ`}
            type="text"
            list={`${id}-catalogue`}
            value={valeur}
            onChange={auChangement}
            onKeyDown={auClavier}
            maxLength={200}
            autoComplete="off"
            enterKeyHint="done"
            placeholder="ex. tomate, oignon, poulet"
            disabled={plein}
            aria-describedby={`${id}-aide`}
          />
          <button type="button" className="bouton petit" onClick={() => valider(valeur)} disabled={plein || !valeur.trim()}>
            <Icone nom="plus" />Ajouter
          </button>
        </div>
        <span className="aide" id={`${id}-aide`}>
          {plein ? `${MAX_PRODUITS} produits au plus.` : "Appuie sur Entrée ou tape une virgule après chaque produit."}
        </span>
      </div>
      <datalist id={`${id}-catalogue`}>
        {catalogue.map((nom) => (
          <option key={nom} value={nom} />
        ))}
      </datalist>
    </div>
  );
}
