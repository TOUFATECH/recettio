"use client";

// Formulaire « Commander ses courses » : produits modifiables, retrait ou livraison, magasin, adresse,
// créneau, téléphone et note. Les produits partent en JSON dans un champ caché (validé par Zod côté serveur).
import Link from "next/link";
import { startTransition, useActionState, useState, type FormEvent } from "react";
import Icone from "@/components/Icone";
import { passerCommande, type EtatCommande } from "@/app/commandes/actions";
import MessageEtat from "./MessageEtat";
import { CRENEAUX } from "./commandes";
import styles from "./commandes.module.scss";

/** Produit de départ (lignes non cochées de la liste de courses). */
export type ProduitCommande = { nom: string; quantite: number | null; unite: string };

/** Ligne en cours d'édition : clé stable pour React, quantité saisie en texte (virgule acceptée). */
type LigneEditee = { cle: number; nom: string; quantite: string; unite: string };

/** Convertit la quantité saisie (« 1,5 ») en nombre, ou null si vide. */
function versNombre(texte: string): number | null {
  const t = texte.trim().replace(",", ".");
  return t === "" ? null : Number(t);
}

/** Formulaire de commande ; après l'envoi, le serveur redirige vers la page de suivi. */
export default function FormulaireCommande({ produits }: { produits: ProduitCommande[] }) {
  const [etat, action, enCours] = useActionState<EtatCommande, FormData>(passerCommande, null);
  const [lignes, setLignes] = useState<LigneEditee[]>(() =>
    produits.map((p, i) => ({ cle: i, nom: p.nom, quantite: p.quantite === null ? "" : String(p.quantite).replace(".", ","), unite: p.unite })),
  );
  const [prochaineCle, setProchaineCle] = useState(produits.length);
  const [mode, setMode] = useState<"retrait" | "livraison">("retrait");

  /** Modifie un champ d'une ligne. */
  const modifier = (cle: number, champ: "nom" | "quantite" | "unite", valeur: string) =>
    setLignes((liste) => liste.map((l) => (l.cle === cle ? { ...l, [champ]: valeur } : l)));
  /** Ajoute une ligne vide à remplir. */
  const ajouterLigne = () => {
    setLignes((liste) => [...liste, { cle: prochaineCle, nom: "", quantite: "", unite: "" }]);
    setProchaineCle((c) => c + 1);
  };

  // Lignes envoyées : vides ignorées ; une quantité illisible devient NaN et sera refusée par le serveur.
  const lignesJson = JSON.stringify(
    lignes.filter((l) => l.nom.trim() !== "").map((l) => ({ nom: l.nom, quantite: versNombre(l.quantite), unite: l.unite })),
  );

  /** Envoi manuel (et non via `action`) : React ne vide pas le formulaire si le serveur signale une erreur. */
  const envoyer = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const donnees = new FormData(e.currentTarget);
    startTransition(() => action(donnees));
  };

  return (
    <form onSubmit={envoyer} className={styles.formulaire}>
      <input type="hidden" name="lignes" value={lignesJson} />

      <section className="tuile" aria-labelledby="titre-produits">
        <h2 id="titre-produits">Produits ({lignes.length})</h2>
        {lignes.length === 0 && (
          <p>
            Ta liste de courses est vide. Ajoute des produits ci-dessous ou <Link href="/courses">retourne à ta liste</Link>.
          </p>
        )}
        <ul className={styles.lignes}>
          {lignes.map((l, i) => (
            <li key={l.cle}>
              <div className="champ">
                <label htmlFor={`ligne-nom-${l.cle}`}>Produit {i + 1}</label>
                <input id={`ligne-nom-${l.cle}`} type="text" value={l.nom} maxLength={80} autoComplete="off" onChange={(e) => modifier(l.cle, "nom", e.target.value)} />
              </div>
              <div className={`champ ${styles.court}`}>
                <label htmlFor={`ligne-qte-${l.cle}`}>Quantité</label>
                <input id={`ligne-qte-${l.cle}`} type="text" inputMode="decimal" value={l.quantite} autoComplete="off" onChange={(e) => modifier(l.cle, "quantite", e.target.value)} />
              </div>
              <div className={`champ ${styles.court}`}>
                <label htmlFor={`ligne-unite-${l.cle}`}>Unité</label>
                <input id={`ligne-unite-${l.cle}`} type="text" value={l.unite} maxLength={20} autoComplete="off" onChange={(e) => modifier(l.cle, "unite", e.target.value)} />
              </div>
              <button type="button" className="bouton-icone" onClick={() => setLignes((liste) => liste.filter((x) => x.cle !== l.cle))}>
                <Icone nom="poubelle" libelle={`Retirer ${l.nom || `le produit ${i + 1}`} de la commande`} />
              </button>
            </li>
          ))}
        </ul>
        <button type="button" className="bouton petit bouton-secondaire" onClick={ajouterLigne}>
          <Icone nom="plus" />Ajouter un produit
        </button>
      </section>

      <section className="tuile" aria-labelledby="titre-livraison">
        <h2 id="titre-livraison">Retrait ou livraison</h2>
        <fieldset className={styles.groupe}>
          <legend className="visuellement-cache">Mode de réception</legend>
          <label className="case">
            <input type="radio" name="mode" value="retrait" checked={mode === "retrait"} onChange={() => setMode("retrait")} />
            Je passe la chercher en magasin
          </label>
          <label className="case">
            <input type="radio" name="mode" value="livraison" checked={mode === "livraison"} onChange={() => setMode("livraison")} />
            Je me fais livrer
          </label>
        </fieldset>

        <div className="champ">
          <label htmlFor="commande-magasin">Magasin souhaité (facultatif)</label>
          <input id="commande-magasin" name="magasin" type="text" maxLength={120} autoComplete="off" placeholder="Ex. le magasin le plus proche de chez moi" />
        </div>

        {mode === "livraison" && (
          <div className="champ">
            <label htmlFor="commande-adresse">Adresse de livraison</label>
            <textarea id="commande-adresse" name="adresse" required minLength={5} maxLength={300} autoComplete="street-address" aria-describedby="commande-adresse-aide" />
            <span id="commande-adresse-aide" className="aide">Village, rue, point de repère (ex. « à côté de la mosquée »).</span>
          </div>
        )}

        <div className="champ">
          <label htmlFor="commande-creneau">Créneau</label>
          <select id="commande-creneau" name="creneau" required defaultValue={CRENEAUX[0]}>
            {CRENEAUX.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>

        <div className="champ">
          <label htmlFor="commande-telephone">Téléphone</label>
          <input id="commande-telephone" name="telephone" type="tel" inputMode="tel" autoComplete="tel" required maxLength={20} placeholder="0639 12 34 56" aria-describedby="commande-telephone-aide" />
          <span id="commande-telephone-aide" className="aide">Pour te rappeler et confirmer la commande.</span>
        </div>

        <div className="champ">
          <label htmlFor="commande-note">Note (facultatif)</label>
          <textarea id="commande-note" name="note" maxLength={500} placeholder="Ex. bananes pas trop mûres, sonner deux fois…" />
        </div>
      </section>

      <MessageEtat etat={etat} />
      <button type="submit" className="bouton corail large" disabled={enCours} aria-disabled={enCours}>
        <Icone nom="camion" />{enCours ? "Envoi de la commande…" : "Envoyer ma commande"}
      </button>
    </form>
  );
}
