// Page de connexion : e-mail + mot de passe, puis retour sur la page demandée (?suite=…).
import { redirect } from "next/navigation";
import { metadataPour } from "@/lib/seo";
import { membreCourant } from "@/lib/session";
import { cheminInterne } from "@/app/auth/chemins";
import FormulaireConnexion from "@/components/compte/FormulaireConnexion";
import styles from "@/components/compte/auth.module.scss";

/** Titre et description de la page (seo/mots-cles.json). */
export const metadata = metadataPour("/connexion");

/** Messages affichés selon le paramètre d'adresse (lien expiré, compte supprimé). */
const INFOS: Record<string, { texte: string; erreur: boolean }> = {
  lien: { texte: "Ce lien n'est plus valable (déjà utilisé ou expiré). Connecte-toi, ou redemande un lien depuis « Mot de passe oublié ».", erreur: true },
  "compte-supprime": { texte: "Ton compte et tes données ont bien été supprimés. À bientôt peut-être sur Recettio !", erreur: false },
};

/** Page de connexion ; un membre déjà connecté est renvoyé directement vers la suite. */
export default async function PageConnexion({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const suite = cheminInterne(params.suite);
  if (await membreCourant()) redirect(suite ?? "/compte");

  const cle = typeof params.erreur === "string" ? params.erreur : typeof params.info === "string" ? params.info : "";
  const info = INFOS[cle];

  return (
    <main className="conteneur">
      <section className={`tuile ${styles.cadre}`} aria-labelledby="titre-connexion">
        <h1 id="titre-connexion">Connexion à Recettio</h1>
        <p>Ta connexion Recettio te donne accès à ton stock, ta liste de courses, tes favoris et tes commandes, sur tous tes appareils.</p>
        {info && <p className={`message ${info.erreur ? "erreur" : "ok"}`} role="status">{info.texte}</p>}
        <FormulaireConnexion suite={suite} />
      </section>
    </main>
  );
}
