import { FOOTER_LINKS, YEAR } from "./content";

export function Footer() {
  return (
    <footer>
      <nav aria-label="Around the page">
        {FOOTER_LINKS.map(([id, label]) => (
          <a key={id} href={`#${id}`}>
            {label}
          </a>
        ))}
      </nav>
      <p>
        <b>
          © {YEAR} Jellico. All rights reserved.
        </b>
      </p>
      <p>
        Jellico is a concept design, not a real product. The bakery and its numbers are made up.
      </p>
    </footer>
  );
}
