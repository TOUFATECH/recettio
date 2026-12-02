// Mise en page racine (app/layout.tsx) : police Nunito servie par le site, styles Sass, thème clair/sombre,
// en-tête, barre d'onglets mobile et pied de page communs à toutes les pages.
import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import type { ReactNode } from "react";
import "../styles/main.scss";
import { THEME_SCRIPT } from "../lib/theme-script";
import { marque, urlDuSite } from "../lib/seo";
import { membreCourant } from "../lib/session";
import Entete from "../components/Entete";
import BarreOnglets from "../components/BarreOnglets";
import Pied from "../components/Pied";

/** Nunito variable (graisses 200 à 1000), fichier woff2 du dépôt : aucune police chargée depuis un autre site. */
const nunito = localFont({
  src: "./fonts/nunito-latin-variable.woff2",
  weight: "200 1000",
  display: "swap",
  variable: "--police-nunito",
});

/** Métadonnées communes ; chaque page précise son titre et sa description (lib/seo.ts). */
export const metadata: Metadata = {
  metadataBase: urlDuSite,
  applicationName: marque,
  title: { default: "Recettio : cuisine avec ce que tu as", template: `%s` },
  appleWebApp: { capable: true, title: marque, statusBarStyle: "default" },
  formatDetection: { telephone: false },
};

/** Couleur de la barre du navigateur mobile et zoom autorisé (accessibilité). */
export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f7f3ea" },
    { media: "(prefers-color-scheme: dark)", color: "#0f1a1b" },
  ],
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

/** Squelette HTML commun ; {children} est le contenu de la page affichée. */
export default async function RootLayout({ children }: { children: ReactNode }) {
  // Le pseudo du membre connecté s'affiche dans l'en-tête (null pour un visiteur).
  const membre = await membreCourant().catch(() => null);
  return (
    <html lang="fr" className={nunito.variable} suppressHydrationWarning>
      <head>
        {/* Thème appliqué avant l'affichage : pas de flash clair/sombre */}
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body>
        <a href="#contenu" className="lien-evitement">Aller au contenu</a>
        <Entete pseudo={membre ? (membre.profil?.pseudo ?? "Mon compte") : null} />
        <div id="contenu" className="contenu-page">{children}</div>
        <Pied />
        <BarreOnglets />
      </body>
    </html>
  );
}
