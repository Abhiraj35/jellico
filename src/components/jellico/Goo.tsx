// The glossy jelly skin behind bars, buttons and speech bubbles.
export function Goo({ dark = false }: { dark?: boolean }) {
  return (
    <span className={dark ? "goo dark" : "goo"} aria-hidden="true">
      <i />
      <i />
      <i />
    </span>
  );
}
