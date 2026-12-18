import { FLAVOURS, KEYWORDS, ROLES, type Flavour, type Role } from "./content";

const ACRONYMS = new Set(
  "hr seo qa pm ceo cfo cto coo cmo pr ai dj pa ea va ca ux ui sdr bdr crm api sql mc tv vc vp pt".split(
    " ",
  ),
);
const FILLER =
  /^(a|an|the|my|our|your|some|good|great|best|really|very|be|is|it|him|her|them|make|want|need|i|to|into|like|me|please)$/i;

const tidy = (text: string) =>
  text
    .split(" ")
    .map((w) => (ACRONYMS.has(w.toLowerCase()) ? w.toUpperCase() : w))
    .join(" ");

/** How a role is said inside a sentence: "writer", "support agent", "HR manager". */
export const roleName = (role: Role) => role.say ?? role.word.toLowerCase();

/** "a" or "an" for whatever job follows. */
export function articleFor(job: string): "a" | "an" {
  const first = tidy(job.trim()).split(" ")[0] ?? "";
  if (/^[A-Z]{2,}$/.test(first)) return /^[AEFHILMNORSX]/.test(first) ? "an" : "a";
  return /^[aeiou]/i.test(first) && !/^(uni|use|eu|one)/i.test(first) ? "an" : "a";
}

/** The label in front of the box: "Make him a", "Make this one an", or just "Make him". */
export function askLabel(typed: string, fallback: string, who: "him" | "this one" = "him"): string {
  if (/^\s*(a|an|the)\s/i.test(typed)) return `Make ${who}`;
  return `Make ${who} ${articleFor(typed.trim() || fallback)}`;
}

const byKeyword = new Map<string, Role>();
for (const line of KEYWORDS.trim().split("\n")) {
  const [mold, words] = line.split(": ");
  const role = ROLES.find((r) => r.mold === mold);
  if (!role || !words) continue;
  for (const w of words.split(" ")) if (!byKeyword.has(w)) byKeyword.set(w, role);
}

const lookUp = (word: string) =>
  byKeyword.get(word) ??
  (word.endsWith("s") ? byKeyword.get(word.slice(0, -1)) : undefined) ??
  (word.endsWith("es") ? byKeyword.get(word.slice(0, -2)) : undefined);

/** Turns any typed job into who he becomes. A job nobody listed still gets a colour of its own. */
export function roleFor(typed: string, current: Flavour): Role | null {
  const words = typed
    .trim()
    .replace(/[^\p{L}\p{M}\p{N}\s'-]/gu, " ")
    .split(/\s+/)
    .filter((w) => w && !FILLER.test(w));
  if (!words.length) return null;
  for (const w of [...words].reverse()) {
    const known = lookUp(w.toLowerCase());
    if (known) return known;
  }
  let hash = 7;
  for (const ch of typed.trim().toLowerCase()) hash = (hash * 31 + (ch.codePointAt(0) ?? 0)) % 9973;
  const n = FLAVOURS.length;
  const first = FLAVOURS[hash % n] ?? "strawberry";
  const flavour = first === current ? (FLAVOURS[(hash + 1) % n] ?? "strawberry") : first;
  return { word: tidy(words.join(" ")), mold: "question", flavour };
}
