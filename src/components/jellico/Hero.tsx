import { Blob } from "./Blob";
import { ROLES } from "./content";
import { Goo } from "./Goo";
import { Wall } from "./Wall";
import { useJellico } from "./state";
import { askLabel, roleName } from "./words";

function Ask() {
  const { role, typed, setTyped, swap, pieces, picked, taught, together, broken } = useJellico();
  const piece = pieces.find((p) => p.id === picked);
  const shown = roleName((piece ? piece.role : role) ?? ROLES[0]!);
  const hint = broken
    ? ""
    : taught === 0
      ? "Pull hard and a piece comes off."
      : taught === 1 && pieces.length
        ? "Change this one, or drop it back on him."
        : "";
  return (
    <div className="press">
      <p className="hint">{hint}</p>
      <form className="ask" onSubmit={(e) => e.preventDefault()}>
        <Goo dark />
        <div className="line">
          <label htmlFor="role">{askLabel(typed, shown, piece ? "this one" : "him")}</label>
          <input
            id="role"
            value={typed}
            placeholder={shown}
            maxLength={40}
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            enterKeyHint="go"
            onChange={(e) => setTyped(e.target.value)}
          />
        </div>
        {pieces.length > 0 && (
          <button type="button" className="fat quiet" onClick={together}>
            Merge
          </button>
        )}
        <button type="button" className="fat" onClick={swap}>
          Swap
        </button>
      </form>
    </div>
  );
}

function Knobs() {
  const { auto, setAuto, sound, setSound } = useJellico();
  const change = auto ? "Hold still" : "Carry on changing";
  const noise = sound ? "Turn sound off" : "Turn sound on";
  return (
    <div className="knobs">
      <button type="button" onClick={() => setAuto(!auto)} aria-label={change} title={change}>
        <svg viewBox="0 0 24 24">
          <path d={auto ? "M8 6v12M16 6v12" : "M8.5 6.2v11.6L18 12z"} />
        </svg>
      </button>
      <button type="button" onClick={() => setSound(!sound)} aria-label={noise} title={noise}>
        <svg viewBox="0 0 24 24">
          <path
            d={`M4 9.8v4.4h3.4L12 18V6L7.4 9.8z${
              sound
                ? "M15.4 9.2a4 4 0 0 1 0 5.6M18 6.8a7.4 7.4 0 0 1 0 10.4"
                : "M16 10l4 4M20 10l-4 4"
            }`}
          />
        </svg>
      </button>
    </div>
  );
}

export function Hero() {
  const { broken, role } = useJellico();
  return (
    <section className="hero" id="be">
      <div className="say">
        <h1>What do you want your agent to be?</h1>
        <p className="sub">
          Jellico is one AI agent that turns into whoever you need. For a big job, he splits into a
          whole team.
        </p>
        {broken && (
          <p>
            This browser can’t draw him. He needs WebGL 2, which any recent Chrome, Edge, Safari or
            Firefox has.
          </p>
        )}
      </div>
      <div className="room">
        <Wall word={role?.word ?? "Jellico"} />
        <Blob />
      </div>
      <Ask />
      <Knobs />
    </section>
  );
}
