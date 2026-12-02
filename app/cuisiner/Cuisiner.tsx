"use client";

// Formulaire principal de la page Cuisiner : onglets Photo / Liste / Envie (role="tablist"), liste de produits,
// envie facultative, filtres, puis « Voir les plats possibles » qui ouvre /resultats avec tout dans l'adresse.
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition, type FormEvent, type KeyboardEvent } from "react";
import Icone, { type NomIcone } from "@/components/Icone";
import { ajouterAuStock } from "@/app/stock/actions";
import type { Categorie, Regime } from "@/types/base";
import Filtres from "./Filtres";
import { PucesProduits, SaisieProduit } from "./ListeProduits";
import ModePhoto from "./ModePhoto";
import { comparable, fusionner, produitSimple, type ProduitSaisi } from "./produits";
import styles from "./cuisiner.module.scss";

/** Les trois façons de dire ce qu'on a. */
export type Mode = "photo" | "texte" | "envie";

/** Onglets dans l'ordre d'affichage, avec leur libellé et leur icône. */
const ONGLETS: { mode: Mode; libelle: string; icone: NomIcone }[] = [
  { mode: "photo", libelle: "Photo", icone: "photo" },
  { mode: "texte", libelle: "J'écris mes produits", icone: "crayon" },
  { mode: "envie", libelle: "Je veux faire…", icone: "etincelles" },
];

/** Données préparées par le serveur (page.tsx). */
type CuisinerProps = {
  modeInitial: Mode;
  produitsInitiaux: string[];
  envieInitiale: string;
  regimesInitiaux: Regime[];
  tempsInitial: number | null;
  categorieInitiale: Categorie | null;
  /** Noms du catalogue d'ingrédients, pour les suggestions. */
  catalogue: string[];
  /** Noms du stock du membre connecté ; null pour un visiteur. */
  stock: string[] | null;
  /** Arrivée depuis la page Stock (?vers=stock) d'un membre connecté : propose « Ajouter à mon stock ». */
  versStock: boolean;
};

/** Message affiché près du bouton principal ou du bouton de stock. */
type Message = { type: "ok" | "erreur"; texte: string } | null;

/** Formulaire Cuisiner. */
export default function Cuisiner(props: CuisinerProps) {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>(props.modeInitial);
  const [produits, setProduits] = useState<ProduitSaisi[]>(() => fusionner([], props.produitsInitiaux.map(produitSimple)));
  const [envie, setEnvie] = useState(props.envieInitiale);
  const [regimes, setRegimes] = useState<Regime[]>(props.regimesInitiaux);
  const [temps, setTemps] = useState<number | null>(props.tempsInitial);
  const [categorie, setCategorie] = useState<Categorie | null>(props.categorieInitiale);
  const [message, setMessage] = useState<Message>(null);
  const [messageStock, setMessageStock] = useState<Message>(null);
  const [envoiStock, demarrerStock] = useTransition();
  const [navigation, demarrerNavigation] = useTransition();
  const onglets = useRef<Array<HTMLButtonElement | null>>([]);

  /** Change d'onglet et met l'adresse à jour (?mode=…) sans recharger la page. */
  const choisirMode = (nouveau: Mode) => {
    setMode(nouveau);
    setMessage(null);
    const adresse = new URL(window.location.href);
    adresse.searchParams.set("mode", nouveau);
    window.history.replaceState(null, "", adresse.pathname + adresse.search);
  };

  /** Flèches gauche/droite, Début et Fin : navigation entre onglets (motif ARIA « tabs »). */
  const clavierOnglets = (e: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const total = ONGLETS.length;
    const cible =
      e.key === "ArrowRight" ? (index + 1) % total :
      e.key === "ArrowLeft" ? (index - 1 + total) % total :
      e.key === "Home" ? 0 :
      e.key === "End" ? total - 1 : null;
    if (cible === null) return;
    e.preventDefault();
    const onglet = ONGLETS[cible];
    if (!onglet) return;
    choisirMode(onglet.mode);
    onglets.current[cible]?.focus();
  };

  /** Ajoute des produits (saisis, reconnus ou venus du stock) sans doublon. */
  const ajouter = (ajouts: ProduitSaisi[]) => {
    setProduits((avant) => fusionner(avant, ajouts));
    setMessage(null);
  };

  /** Retire un produit de la liste. */
  const retirer = (nom: string) => setProduits((avant) => avant.filter((p) => p.nom !== nom));

  /** Confirme un produit reconnu avec doute. */
  const confirmer = (nom: string) => setProduits((avant) => avant.map((p) => (p.nom === nom ? { ...p, aConfirmer: false } : p)));

  /** Ajoute tous les produits du stock du membre. */
  const depuisStock = () => {
    if (!props.stock || props.stock.length === 0) {
      setMessage({ type: "erreur", texte: "Ton stock est vide pour l'instant." });
      return;
    }
    const avant = new Set(produits.map((p) => comparable(p.nom)));
    const nouveaux = props.stock.filter((n) => !avant.has(comparable(n)));
    ajouter(props.stock.map(produitSimple));
    setMessage({
      type: "ok",
      texte: nouveaux.length ? `${nouveaux.length} produit${nouveaux.length > 1 ? "s" : ""} de ton stock ajouté${nouveaux.length > 1 ? "s" : ""}.` : "Tous les produits de ton stock sont déjà dans la liste.",
    });
  };

  /** Range les produits reconnus dans le stock du membre (Server Action existante). */
  const versMonStock = () => {
    setMessageStock(null);
    demarrerStock(async () => {
      const resultat = await ajouterAuStock(produits.map((p) => ({ nom: p.nom, quantite: p.quantite, unite: p.unite })));
      setMessageStock(resultat.ok ? { type: "ok", texte: resultat.message } : { type: "erreur", texte: resultat.erreur });
    });
  };

  /** « Voir les plats possibles » : ouvre la page des résultats avec produits, envie et filtres dans l'adresse. */
  const envoyer = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const avecProduits = mode !== "envie";
    const texteEnvie = envie.trim();
    if ((!avecProduits || produits.length === 0) && !texteEnvie) {
      setMessage({
        type: "erreur",
        texte: mode === "envie" ? "Écris d'abord ce que tu veux préparer." : mode === "photo" ? "Prends d'abord une photo de tes produits (ou écris-les)." : "Ajoute au moins un produit.",
      });
      return;
    }
    const params = new URLSearchParams();
    if (avecProduits && produits.length) params.set("p", produits.map((p) => p.nom).join(","));
    if (texteEnvie) params.set("envie", texteEnvie);
    if (regimes.length) params.set("r", regimes.join(","));
    if (temps) params.set("t", String(temps));
    if (categorie) params.set("c", categorie);
    demarrerNavigation(() => router.push(`/resultats?${params.toString()}`));
  };

  const listeVisible = mode !== "envie";

  return (
    <form className={styles.formulaire} onSubmit={envoyer} noValidate>
      <div role="tablist" aria-label="Comment veux-tu chercher ?" className={styles.onglets}>
        {ONGLETS.map((o, i) => (
          <button
            key={o.mode}
            ref={(el) => {
              onglets.current[i] = el;
            }}
            type="button"
            role="tab"
            id={`onglet-${o.mode}`}
            aria-selected={mode === o.mode}
            aria-controls={mode === o.mode ? `panneau-${o.mode}` : undefined}
            tabIndex={mode === o.mode ? 0 : -1}
            className={styles.onglet}
            onClick={() => choisirMode(o.mode)}
            onKeyDown={(e) => clavierOnglets(e, i)}
          >
            <Icone nom={o.icone} />
            {o.libelle}
          </button>
        ))}
      </div>

      <section role="tabpanel" id={`panneau-${mode}`} aria-labelledby={`onglet-${mode}`} className={`tuile ${styles.panneau}`}>
        {mode === "photo" && (
          <>
            <h2 className={styles.sousTitre}>Prends tes produits en photo</h2>
            <p className="texte-doux">Frigo ouvert, placard ou panier du marché : jusqu'à 5 photos, l'IA reconnaît les aliments.</p>
            <ModePhoto onReconnus={ajouter} onPasserTexte={() => choisirMode("texte")} />
            {produits.length > 0 && <SaisieProduit catalogue={props.catalogue} onAjouter={(n) => ajouter(n.map(produitSimple))} nombre={produits.length} libelle="Il manque un produit ? Ajoute-le" />}
          </>
        )}

        {mode === "texte" && (
          <>
            <h2 className={styles.sousTitre}>Écris ce que tu as</h2>
            <SaisieProduit catalogue={props.catalogue} onAjouter={(n) => ajouter(n.map(produitSimple))} nombre={produits.length} />
            {props.stock !== null && (
              <button type="button" className="bouton-secondaire bouton petit" onClick={depuisStock}>
                <Icone nom="boite" />Ajouter les produits de mon stock
              </button>
            )}
          </>
        )}

        {mode === "envie" && (
          <>
            <h2 className={styles.sousTitre}>Dis ce que tu veux préparer</h2>
            <label className={`champ ${styles.grandChamp}`}>
              Je veux faire…
              <textarea
                value={envie}
                onChange={(e) => setEnvie(e.target.value)}
                maxLength={300}
                rows={3}
                placeholder="un gâteau au chocolat sans œufs pour 8"
                aria-describedby="exemples-envie"
              />
              <span className="aide" id="exemples-envie">
                Exemples : « un gâteau au chocolat sans œufs pour 8 », « un plat mahorais avec du poisson ».
              </span>
            </label>
          </>
        )}

        {listeVisible && <PucesProduits produits={produits} onRetirer={retirer} onConfirmer={confirmer} />}

        {props.versStock && mode === "photo" && produits.length > 0 && (
          <div className={styles.stock}>
            <button type="button" className="bouton mangue" onClick={versMonStock} disabled={envoiStock}>
              <Icone nom="boite" />
              {envoiStock ? "Enregistrement…" : "Ajouter à mon stock"}
            </button>
            <div aria-live="polite">{messageStock && <p className={`message ${messageStock.type}`}>{messageStock.texte}</p>}</div>
          </div>
        )}
      </section>

      <div className={`tuile ${styles.options}`}>
        {mode !== "envie" && (
          <label className="champ">
            Une envie ? <span className="aide">Facultatif : « plutôt sucré », « un curry », « pour le pique-nique »…</span>
            <input type="text" value={envie} onChange={(e) => setEnvie(e.target.value)} maxLength={300} autoComplete="off" />
          </label>
        )}
        <Filtres regimes={regimes} onRegimes={setRegimes} temps={temps} onTemps={setTemps} categorie={categorie} onCategorie={setCategorie} />
      </div>

      <div className={styles.envoi}>
        <div aria-live="polite">{message && <p className={`message ${message.type}`}>{message.texte}</p>}</div>
        <button type="submit" className="bouton large" disabled={navigation}>
          <Icone nom="recherche" />
          {navigation ? "Recherche en cours…" : "Voir les plats possibles"}
        </button>
      </div>
    </form>
  );
}
