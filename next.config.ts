// Configuration de Next.js pour Recettio : images légères, en-têtes de sécurité, envoi de photos jusqu'à 15 Mo.
import type { NextConfig } from "next";

/** Adresse publique de la base Supabase : seules ses images (photos des recettes des membres) sont autorisées. */
const supabase = process.env.NEXT_PUBLIC_SUPABASE_URL ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL) : null;

const nextConfig: NextConfig = {
  poweredByHeader: false, // en-tête inutile en moins
  output: "standalone", // serveur Node autonome et léger, pour l'image Docker du VPS
  images: {
    formats: ["image/avif", "image/webp"], // images servies au format le plus léger accepté
    // Photos des recettes créées par les membres : stockées dans notre propre Supabase (sous-domaine toufatech)
    remotePatterns: supabase
      ? [{ protocol: supabase.protocol.replace(":", "") as "https" | "http", hostname: supabase.hostname, pathname: "/storage/v1/object/public/**" }]
      : [],
  },
  experimental: {
    serverActions: { bodySizeLimit: "15mb" }, // jusqu'à 5 photos compressées dans le navigateur
  },
  /** En-têtes de sécurité envoyés sur toutes les pages. */
  async headers() {
    return [
      {
        source: "/:chemin*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
          // Caméra autorisée sur notre propre site seulement (photo des produits) ; micro et position refusés.
          { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=()" },
          { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
        ],
      },
    ];
  },
};

export default nextConfig;
