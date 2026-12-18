// Marks where the character sits in a section. The live one is drawn by stage/Stage.tsx;
// the plain ball inside only shows when this browser cannot draw him.
export function Blob() {
  return (
    <i className="spot" aria-hidden="true">
      <span className="blob">
        <span className="eye" />
        <span className="eye" />
      </span>
    </i>
  );
}
