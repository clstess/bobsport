/** Prénom, nom et initiales d'un client (les anciens comptes n'ont que le nom complet). */

export function splitName(full: string) {
  const parts = full.trim().split(/\s+/).filter(Boolean);
  return { first: parts[0] ?? "", last: parts.slice(1).join(" ") };
}

export function namesOf(u: { firstName?: string | null; lastName?: string | null; name: string }) {
  const s = splitName(u.name);
  return { first: u.firstName?.trim() || s.first, last: u.lastName?.trim() || s.last };
}

/** Deux lettres : initiale du prénom + initiale du nom (« Essoin Célestin » → « EC »). */
export function initials(u: { firstName?: string | null; lastName?: string | null; name: string }) {
  const { first, last } = namesOf(u);
  const letter = (w: string) => (w.match(/\p{L}/u)?.[0] ?? "").toLocaleUpperCase("fr");
  return (letter(first) + letter(last)) || letter(u.name) || "?";
}

export const fullName = (first: string, last: string) => `${first.trim()} ${last.trim()}`.trim();
