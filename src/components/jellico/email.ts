import { CONTACT_EMAIL, GET } from "./content";

/** The closing invitation opens a ready-written message in the visitor's own email app. */
export function emailLink(job: string): string {
  return `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(GET.subject)}&body=${encodeURIComponent(GET.body(job))}`;
}
