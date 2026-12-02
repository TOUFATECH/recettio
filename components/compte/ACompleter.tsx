// Marque bien visible d'une information légale à compléter avant la mise en ligne (ex. SIREN).
import styles from "./legal.module.scss";

/** Affiche « [À COMPLÉTER : …] » (ou « [À VALIDER : …] ») surligné. */
export default function ACompleter({ children, verbe = "À COMPLÉTER" }: { children: string; verbe?: "À COMPLÉTER" | "À VALIDER" | "À VÉRIFIER" }) {
  return <mark className={styles.aCompleter}>[{verbe} : {children}]</mark>;
}
