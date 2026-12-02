/**
 * Session du membre côté serveur : qui est connecté, et son profil (pseudo, régimes, allergies).
 */
import "server-only";
import { redirect } from "next/navigation";
import { clientServeur } from "@/lib/supabase/serveur";
import type { Profil } from "@/types/base";

/** Membre connecté : identifiant, e-mail et profil. */
export type Membre = { id: string; email: string; profil: Profil | null };

/** Renvoie le membre connecté, ou null pour un visiteur anonyme. */
export async function membreCourant(): Promise<Membre | null> {
  const supabase = await clientServeur();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return null;
  const { data: profil } = await supabase.from("profils").select("*").eq("id", data.user.id).maybeSingle<Profil>();
  return { id: data.user.id, email: data.user.email ?? "", profil: profil ?? null };
}

/** Renvoie le membre connecté, ou redirige vers /connexion (puis retour sur `suite`). */
export async function exigerMembre(suite: string): Promise<Membre> {
  const membre = await membreCourant();
  if (!membre) redirect(`/connexion?suite=${encodeURIComponent(suite)}`);
  return membre;
}
