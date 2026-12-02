// app/manifest.ts : rend Recettio installable sur l'écran d'accueil du téléphone, comme une application.
import type { MetadataRoute } from "next";

/** Manifeste de l'application web (nom, icônes, couleurs, raccourcis). */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Recettio — cuisine avec ce que tu as",
    short_name: "Recettio",
    description: "Prends tes produits en photo : Recettio te propose les plats possibles et la liste de courses.",
    start_url: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#f7f3ea",
    theme_color: "#0e6e73",
    lang: "fr",
    categories: ["food", "lifestyle"],
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/marque/recettio-icone-192.png", sizes: "192x192", type: "image/png" },
      { src: "/marque/recettio-icone-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Photo de mes produits", url: "/cuisiner?mode=photo" },
      { name: "Ma liste de courses", url: "/courses" },
    ],
  };
}
