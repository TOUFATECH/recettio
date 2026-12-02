/**
 * Proxy Next.js 16 (ancien « middleware ») : rafraîchit la session Supabase à chaque visite
 * et protège les espaces réservés aux membres (stock, courses, commandes, favoris, compte…).
 */
import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { fetchServeur } from "./lib/supabase/config";

/** Pages qui demandent d'être connecté : sinon, renvoi vers /connexion puis retour à la page demandée. */
const RESERVEES = ["/stock", "/courses", "/commandes", "/favoris", "/mes-recettes", "/compte", "/recettes/nouvelle"];

/** Rafraîchit la session, puis redirige vers la connexion si la page est réservée et le visiteur anonyme. */
export async function proxy(requete: NextRequest) {
  let reponse = NextResponse.next({ request: requete });
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const cle = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !cle) return reponse; // site mal configuré : les pages afficheront l'erreur explicite

  const supabase = createServerClient(url, cle, {
    global: { fetch: fetchServeur }, // réseau interne du VPS
    cookies: {
      getAll: () => requete.cookies.getAll(),
      setAll: (liste) => {
        for (const { name, value } of liste) requete.cookies.set(name, value);
        reponse = NextResponse.next({ request: requete });
        for (const { name, value, options } of liste) reponse.cookies.set(name, value, options);
      },
    },
  });

  // getUser() vérifie le jeton auprès du serveur d'authentification (getSession() seul ne suffit pas).
  const { data } = await supabase.auth.getUser();
  const chemin = requete.nextUrl.pathname;
  const reservee = RESERVEES.some((p) => chemin === p || chemin.startsWith(`${p}/`)) || /^\/recettes\/[^/]+\/modifier$/.test(chemin);
  if (reservee && !data.user) {
    const connexion = requete.nextUrl.clone();
    connexion.pathname = "/connexion";
    connexion.search = `?suite=${encodeURIComponent(chemin + requete.nextUrl.search)}`;
    return NextResponse.redirect(connexion);
  }
  return reponse;
}

/** Le proxy ne tourne pas sur les fichiers statiques ni les images. */
export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icon|apple-icon|manifest.webmanifest|recettes/recettio-|marque/|fonts/|robots.txt|sitemap.xml).*)"],
};
