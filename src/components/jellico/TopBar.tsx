import { TOP_LINKS } from "./content";
import { Goo } from "./Goo";
import { useJellico } from "./state";

export function TopBar() {
  // the steps of the day story ("day-2") all belong to the same link
  const here = useJellico().section.split("-")[0];
  return (
    <header className="nav">
      <Goo />
      <a className="logo" href="#be">
        Jellico
      </a>
      <nav aria-label="On this page">
        {TOP_LINKS.map(([id, label]) => (
          <a key={id} href={`#${id}`} aria-current={here === id ? "location" : undefined}>
            {label}
          </a>
        ))}
      </nav>
      <a className="cta" href="#get">
        <Goo dark />
        <span>Get Jellico</span>
      </a>
    </header>
  );
}
