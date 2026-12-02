// app/robots.ts : /robots.txt — tout est indexable sauf les espaces personnels et les routes techniques.
import type { MetadataRoute } from "next";
import { urlDuSite } from "../lib/seo";

/** /robots.txt : pages publiques indexables, sitemap annoncé aux moteurs. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/api/", "/compte", "/stock", "/courses", "/commandes", "/favoris", "/mes-recettes", "/resultats", "/auth/"],
    },
    sitemap: new URL("/sitemap.xml", urlDuSite).href,
  };
}
