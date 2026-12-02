"use client";

// Formulaire d'ajout au stock : nom (suggestions du catalogue), quantité, unité, date de péremption facultative.
import { useActionState } from "react";
import Icone from "@/components/Icone";
import { ajouterProduitStock, type EtatAjoutStock } from "@/app/stock/actions";
import BoutonEnvoi from "./BoutonEnvoi";
import MessageEtat from "./MessageEtat";
import styles from "./stock.module.scss";

/** Unités proposées (le membre peut en écrire une autre). */
const UNITES = ["g", "kg", "ml", "L", "pièce", "botte", "boîte", "sachet", "pot", "bouteille"];

/** Propriétés : noms d'ingrédients du catalogue proposés pendant la saisie. */
type FormulaireAjoutStockProps = { suggestions: string[] };

/** Formulaire d'ajout ; les suggestions passent par une <datalist> native (accessible au clavier). */
export default function FormulaireAjoutStock({ suggestions }: FormulaireAjoutStockProps) {
  const [etat, action] = useActionState<EtatAjoutStock, FormData>(ajouterProduitStock, null);
  return (
    <form action={action} className={styles.ajout}>
      <div className="champ">
        <label htmlFor="stock-nom">Produit</label>
        <input id="stock-nom" name="nom" type="text" list="stock-catalogue" autoComplete="off" required maxLength={80} placeholder="Ex. tomates, riz, lait de coco" />
        <datalist id="stock-catalogue">
          {suggestions.map((s) => (
            <option key={s} value={s} />
          ))}
        </datalist>
      </div>
      <div className={styles.deuxChamps}>
        <div className="champ">
          <label htmlFor="stock-quantite">Quantité</label>
          <input id="stock-quantite" name="quantite" type="text" inputMode="decimal" autoComplete="off" pattern="[0-9]+([.,][0-9]+)?" placeholder="Ex. 2" />
        </div>
        <div className="champ">
          <label htmlFor="stock-unite">Unité</label>
          <input id="stock-unite" name="unite" type="text" list="stock-unites" autoComplete="off" maxLength={20} placeholder="Ex. kg" />
          <datalist id="stock-unites">
            {UNITES.map((u) => (
              <option key={u} value={u} />
            ))}
          </datalist>
        </div>
      </div>
      <div className="champ">
        <label htmlFor="stock-peremption">Date de péremption</label>
        <input id="stock-peremption" name="peremption" type="date" aria-describedby="stock-peremption-aide" />
        <span id="stock-peremption-aide" className="aide">Facultatif : Recettio te préviendra 3 jours avant.</span>
      </div>
      <MessageEtat etat={etat} />
      <BoutonEnvoi enCours="Ajout…"><Icone nom="plus" />Ajouter au stock</BoutonEnvoi>
    </form>
  );
}
