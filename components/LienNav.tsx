"use client";

// Lien de navigation qui se signale comme « page en cours » (aria-current) quand on est dessus.
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

/** Propriétés : adresse cible, contenu du lien, classe facultative. */
type LienNavProps = { href: string; children: ReactNode; className?: string };

/** Lien de menu : aria-current="page" sur la page en cours et ses sous-pages. */
export default function LienNav({ href, children, className }: LienNavProps) {
  const chemin = usePathname();
  const actif = href === "/" ? chemin === "/" : chemin === href || chemin.startsWith(`${href}/`);
  return (
    <Link href={href} className={className} aria-current={actif ? "page" : undefined}>
      {children}
    </Link>
  );
}
