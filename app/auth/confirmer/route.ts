// Lien reçu par e-mail (activation du compte, mot de passe oublié, changement d'adresse) :
// vérifie le jeton auprès de Supabase, ouvre la session, puis redirige vers la page prévue.
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { clientServeur } from "@/lib/supabase/serveur";
import { cheminInterne, urlSite } from "../chemins";

/** Types de liens acceptés par verifyOtp. */
const SchemaType = z.enum(["signup", "invite", "magiclink", "recovery", "email_change", "email"]);
/** Jeton ou code reçu dans l'adresse : longueur bornée, caractères simples. */
const SchemaJeton = z.string().trim().min(6).max(512).regex(/^[A-Za-z0-9_-]+$/);

/** Construit l'adresse absolue de redirection (adresse publique du site, pas l'adresse interne du serveur). */
function vers(chemin: string): URL {
  return new URL(chemin, `${urlSite()}/`);
}

/** GET /auth/confirmer?token_hash=…&type=…&suite=…  ou  ?code=…&suite=… */
export async function GET(requete: NextRequest) {
  const params = requete.nextUrl.searchParams;
  const type = SchemaType.safeParse(params.get("type"));
  const suiteDemandee = cheminInterne(params.get("suite"));
  // Après un lien de mot de passe oublié sans « suite », on mène quand même au formulaire.
  const suite = suiteDemandee ?? (type.success && type.data === "recovery" ? "/nouveau-mot-de-passe" : "/compte");

  const supabase = await clientServeur();
  const tokenHash = SchemaJeton.safeParse(params.get("token_hash"));
  const code = SchemaJeton.safeParse(params.get("code"));

  let reussi = false;
  if (tokenHash.success && type.success) {
    const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash.data, type: type.data });
    reussi = !error;
  } else if (code.success) {
    const { error } = await supabase.auth.exchangeCodeForSession(code.data);
    reussi = !error;
  }

  // Les cookies de session posés par clientServeur() accompagnent cette redirection.
  return NextResponse.redirect(reussi ? vers(suite) : vers("/connexion?erreur=lien"));
}
