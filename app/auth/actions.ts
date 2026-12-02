"use server";

// Actions serveur des comptes (Supabase Auth) : inscription, connexion, mot de passe oublié,
// nouveau mot de passe et déconnexion. Entrées validées par Zod, messages en français.
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { clientServeur } from "@/lib/supabase/serveur";
import { cheminInterne, urlSite } from "./chemins";

/** État renvoyé aux formulaires (useActionState) : null au départ, puis succès ou erreur lisible. */
export type EtatFormulaire =
  | null
  | { ok: true; message: string }
  | { ok: false; erreur: string; email?: string; pseudo?: string };

/** Longueur minimale d'un mot de passe (rappelée dans les conseils affichés). */
const MIN_MOT_DE_PASSE = 10;

const SchemaEmail = z.string().trim().toLowerCase().max(254, "Adresse e-mail trop longue.").pipe(z.email("Adresse e-mail invalide."));
const SchemaMotDePasse = z
  .string()
  .min(MIN_MOT_DE_PASSE, `Ton mot de passe doit faire au moins ${MIN_MOT_DE_PASSE} caractères.`)
  .max(72, "Ton mot de passe ne doit pas dépasser 72 caractères."); // limite de l'algorithme bcrypt

const SchemaInscription = z.object({
  pseudo: z.string().trim().min(2, "Ton pseudo doit faire au moins 2 caractères.").max(40, "Ton pseudo ne doit pas dépasser 40 caractères."),
  email: SchemaEmail,
  motDePasse: SchemaMotDePasse,
  cgu: z.literal("oui", { error: "Accepte les conditions d'utilisation pour créer ton compte." }),
});

const SchemaConnexion = z.object({
  email: SchemaEmail,
  motDePasse: z.string().min(1, "Écris ton mot de passe.").max(200),
});

/** Message commun, que l'adresse ait déjà un compte ou non (ne pas révéler qui est inscrit). */
const MESSAGE_INSCRIPTION = "Vérifie ta boîte mail pour activer ton compte (pense à regarder dans les indésirables).";
const MESSAGE_OUBLI = "Si un compte existe avec cette adresse, tu vas recevoir un e-mail avec un lien pour choisir un nouveau mot de passe.";

/** Premier message d'erreur Zod, lisible par le visiteur. */
function premiereErreur(erreur: z.ZodError): string {
  return erreur.issues[0]?.message ?? "Formulaire incomplet.";
}

/** Lit un champ texte d'un formulaire (chaîne vide si absent ou si c'est un fichier). */
function champ(formData: FormData, nom: string): string {
  const valeur = formData.get(nom);
  return typeof valeur === "string" ? valeur : "";
}

/**
 * Inscription : crée le compte (le pseudo est transmis au trigger qui crée le profil).
 * Si la confirmation par e-mail est désactivée, une session est renvoyée : redirection immédiate.
 */
export async function inscrire(_etat: EtatFormulaire, formData: FormData): Promise<EtatFormulaire> {
  const pseudo = champ(formData, "pseudo");
  const email = champ(formData, "email");
  const lus = SchemaInscription.safeParse({ pseudo, email, motDePasse: champ(formData, "motDePasse"), cgu: champ(formData, "cgu") });
  if (!lus.success) return { ok: false, erreur: premiereErreur(lus.error), email, pseudo };

  const supabase = await clientServeur();
  const { data, error } = await supabase.auth.signUp({
    email: lus.data.email,
    password: lus.data.motDePasse,
    options: { data: { pseudo: lus.data.pseudo }, emailRedirectTo: `${urlSite()}/auth/confirmer` },
  });

  if (error) {
    if (error.code === "weak_password") {
      return { ok: false, erreur: "Ce mot de passe est trop facile à deviner : choisis-en un plus long ou plus original.", email, pseudo };
    }
    if (error.code === "over_email_send_rate_limit" || error.code === "over_request_rate_limit") {
      return { ok: false, erreur: "Trop de tentatives en peu de temps. Patiente quelques minutes puis réessaie.", email, pseudo };
    }
    // « Adresse déjà inscrite » (confirmation désactivée) : même réponse qu'une inscription réussie.
    if (error.code === "user_already_exists" || error.code === "email_exists") return { ok: true, message: MESSAGE_INSCRIPTION };
    return { ok: false, erreur: "L'inscription n'a pas pu aboutir. Réessaie dans un instant.", email, pseudo };
  }

  if (data.session) {
    revalidatePath("/", "layout");
    redirect(cheminInterne(champ(formData, "suite")) ?? "/");
  }
  return { ok: true, message: MESSAGE_INSCRIPTION };
}

/** Connexion par e-mail et mot de passe, puis retour sur la page demandée (chemin interne seulement). */
export async function connecter(_etat: EtatFormulaire, formData: FormData): Promise<EtatFormulaire> {
  const email = champ(formData, "email");
  const lus = SchemaConnexion.safeParse({ email, motDePasse: champ(formData, "motDePasse") });
  if (!lus.success) return { ok: false, erreur: premiereErreur(lus.error), email };

  const supabase = await clientServeur();
  const { error } = await supabase.auth.signInWithPassword({ email: lus.data.email, password: lus.data.motDePasse });
  if (error) {
    if (error.code === "email_not_confirmed") {
      return { ok: false, erreur: "Ton adresse n'est pas encore confirmée : clique sur le lien reçu par e-mail.", email };
    }
    if (error.code === "over_request_rate_limit") {
      return { ok: false, erreur: "Trop de tentatives. Patiente quelques minutes puis réessaie.", email };
    }
    return { ok: false, erreur: "E-mail ou mot de passe incorrect.", email };
  }

  revalidatePath("/", "layout");
  redirect(cheminInterne(champ(formData, "suite")) ?? "/");
}

/** Mot de passe oublié : envoie un lien de réinitialisation (réponse identique que le compte existe ou non). */
export async function demanderReinitialisation(_etat: EtatFormulaire, formData: FormData): Promise<EtatFormulaire> {
  const email = champ(formData, "email");
  const lus = SchemaEmail.safeParse(email);
  if (!lus.success) return { ok: false, erreur: premiereErreur(lus.error), email };

  const supabase = await clientServeur();
  // Erreur éventuelle ignorée volontairement : un message différent révélerait l'existence du compte.
  await supabase.auth.resetPasswordForEmail(lus.data, {
    redirectTo: `${urlSite()}/auth/confirmer?suite=${encodeURIComponent("/nouveau-mot-de-passe")}`,
  });
  return { ok: true, message: MESSAGE_OUBLI };
}

/**
 * Nouveau mot de passe pour le membre connecté (session ouverte par le lien reçu par e-mail,
 * ou changement depuis /compte).
 */
export async function changerMotDePasse(_etat: EtatFormulaire, formData: FormData): Promise<EtatFormulaire> {
  const motDePasse = champ(formData, "motDePasse");
  const lus = SchemaMotDePasse.safeParse(motDePasse);
  if (!lus.success) return { ok: false, erreur: premiereErreur(lus.error) };
  if (motDePasse !== champ(formData, "confirmation")) return { ok: false, erreur: "Les deux mots de passe ne sont pas identiques." };

  const supabase = await clientServeur();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { ok: false, erreur: "Le lien a expiré. Redemande un e-mail depuis « Mot de passe oublié »." };

  const { error } = await supabase.auth.updateUser({ password: lus.data });
  if (error) {
    if (error.code === "same_password") return { ok: false, erreur: "Choisis un mot de passe différent de l'ancien." };
    if (error.code === "weak_password") return { ok: false, erreur: "Ce mot de passe est trop facile à deviner : choisis-en un plus long ou plus original." };
    if (error.code === "reauthentication_needed") return { ok: false, erreur: "Par sécurité, déconnecte-toi puis utilise « Mot de passe oublié » pour changer ton mot de passe." };
    return { ok: false, erreur: "Le mot de passe n'a pas pu être changé. Réessaie." };
  }
  return { ok: true, message: "C'est fait : ton nouveau mot de passe est enregistré." };
}

/** Déconnexion, puis retour à l'accueil. */
export async function deconnecter(): Promise<void> {
  const supabase = await clientServeur();
  await supabase.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/");
}
