import { useEffect, useRef } from "react";

import { MATES, ROLES } from "../content";
import { useJellico } from "../state";
import { LIT } from "./colours";
import { MOLD_NAMES, moldIndex } from "./molds";
import { wrap } from "./reel";
import { Renderer } from "./render";
import { CORE, Sim } from "./sim";
import { Sound } from "./sound";

/** The live character: one canvas behind the page, plus a name tag under every loose piece. */
export function Stage() {
  const { role, mold, flavour, section, step, pieces, picked, sound, hands, setBroken, sim: simRef, reel, list } = useJellico();
  const canvas = useRef<HTMLCanvasElement>(null);
  const plates = useRef(new Map<string, HTMLElement>());
  const sounds = useRef<Sound | null>(null);
  const handsRef = useRef(hands);
  handsRef.current = hands;
  const roleRef = useRef(role);
  roleRef.current = role;
  /** The section he is in. In the row of jobs the row decides his shape, not the page. */
  const where = useRef("");
  /** In the middle step of "He splits" his team is out. */
  const teamOut = section === "team" && step === 1;
  const teamRef = useRef(teamOut);
  teamRef.current = teamOut;

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    let renderer: Renderer;
    try {
      renderer = new Renderer(el);
    } catch {
      setBroken(true);
      return;
    }
    const sim = new Sim(LIT.strawberry);
    const snd = new Sound();
    simRef.current = sim;
    sounds.current = snd;
    sim.calm = reel.calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    sim.hooks = {
      tap: (id) => {
        if (where.current !== "be") { handsRef.current.tap(id); return; }
        sim.ripple(id, () => {
          if (where.current === "be") handsRef.current.tap(id);
        });
      },
      pinch: (id) => handsRef.current.pinch(id),
      returned: (id) => handsRef.current.returned(id),
      sound: (name) => snd.play(name),
    };

    // On a device that cannot keep up he is drawn with fewer pixels, rather than in slow motion.
    let w = 0, h = 0, dpr = 1, sharp = 1, slow = 0;
    const size = () => {
      w = window.innerWidth;
      h = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 1.5) * sharp;
      renderer.resize(w, h, dpr);
    };
    size();

    // Shapes are worked out one at a time while nothing else is going on, so a change never stutters.
    let learnt = 1, warm = 0, cheer = 0;
    const learn = () => {
      while (learnt < MOLD_NAMES.length && !renderer.learn(learnt)) learnt++;
      if (learnt < MOLD_NAMES.length) warm = window.setTimeout(learn, 80);
    };
    warm = window.setTimeout(learn, 500);

    // He lives in whichever section's spot is nearest the middle of the screen.
    const spots = [...document.querySelectorAll<HTMLElement>(".jellico .spot")];
    const whoSpot = spots.find((spot) => spot.closest("#who"));
    const look = (place: number) => {
      const r = ROLES[reel.who(place)]!;
      return { mold: moldIndex(r.mold), col: LIT[r.flavour] };
    };
    const mateSpots = [...document.querySelectorAll<HTMLElement>(".jellico .team .mate")];
    let section = "", first = true, rowSides = 0, since = 0, told = -1, laid = "", team = false;

    /** Puts each name in the list on the page where its body is drawn. */
    const lay = () => {
      const ul = list.current, spot = whoSpot?.getBoundingClientRect();
      if (!ul || !spot?.width) return;
      const box = ul.getBoundingClientRect(), R = Math.min(spot.width, spot.height) / 2;
      const cx = spot.left + spot.width / 2 - box.left, cy = spot.top + spot.height / 2 - box.top;
      const key = [reel.pos, cx, cy, R, reel.sides].map((v) => v.toFixed(2)).join();
      if (key === laid) return;
      laid = key;
      [...ul.children].forEach((li, i) => {
        const style = (li as HTMLElement).style;
        const away = wrap(-reel.count / 2, reel.count / 2, i - reel.pos), far = Math.abs(away);
        const shown = far < reel.sides + 0.42;
        style.visibility = shown ? "" : "hidden";
        if (!shown) return;
        const a = reel.at(away), x = cx + a.x, y = cy + a.drop * 2 * R;
        const edge = Math.min(x + box.left, w - x - box.left);
        style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`;
        style.setProperty("--wide", `${(2 * R * a.size).toFixed(1)}px`);
        style.setProperty("--name", Math.max(0, Math.min(1, (far - 0.4) * 2.5, (edge - 64) / 20)).toFixed(2));
      });
    };

    const place = (dt: number, now: number) => {
      let best: DOMRect | null = null, bestEl: HTMLElement | null = null, bestFar = Infinity;
      for (const spot of spots) {
        const r = spot.getBoundingClientRect();
        if (!r.width) continue;
        const far = Math.abs(r.top + r.height / 2 - h / 2);
        if (far < bestFar) { bestFar = far; best = r; bestEl = spot; }
      }
      if (!best || !bestEl) return;
      // a stop is a whole section, or one step of the day story
      const id = bestEl.closest<HTMLElement>("[data-stop]")?.dataset["stop"] ?? bestEl.closest("section")?.id ?? "";
      if (id !== section) {
        if (section === "who") {
          // the row melts back into him, and the page keeps whoever he was last
          sim.rowIn();
          rowSides = 0;
          if (reel.who() !== told) handsRef.current.turn(ROLES[reel.who()]!);
        }
        section = where.current = id;
        handsRef.current.stop(id);
        if (id === "who") {
          const now = roleRef.current, known = now ? ROLES.indexOf(now) : -1;
          reel.start(Math.max(known, 0));
          told = known;
          const me = look(reel.middle);
          sim.shape(CORE, me.mold);
          sim.paint(CORE, me.col);
        }
      }
      // "He splits": four come off him and go to their corners, then melt back and he jumps for joy
      const split = id === "team" && teamRef.current;
      if (split !== team) {
        team = split;
        if (split) {
          sim.rowOut(MATES.map((m) => ({ id: m.id, mold: moldIndex(m.role.mold), col: LIT[m.role.flavour] })));
          for (const m of MATES) sim.work(m.id, true);
        } else {
          sim.rowIn();
          if (id === "team") cheer = window.setTimeout(() => sim.cheer(), 650);
        }
      }
      if (team) mateSpots.forEach((spot, i) => {
        const r = spot.getBoundingClientRect();
        sim.place(`t${i}`, r.left + r.width / 2, r.top + r.height / 2, Math.min(r.width, r.height) / 2);
      });
      if (id !== "who") {
        // he fills the short side of his spot, and makes room while his team is out
        const R = (Math.min(best.height, best.width) / 2) * (team ? 0.66 : 1);
        sim.setHome(best.left + best.width / 2, best.top + best.height / 2, R, first);
      } else {
        const R = Math.min(best.width, best.height) / 2;
        const cx = best.left + best.width / 2, cy = best.top + best.height / 2;
        reel.sides = w < 700 ? 1 : 2;
        reel.step = Math.min(R * 2 * 1.16, w * 0.5);
        reel.far = Math.max(0.5, Math.min(0.78, (w / 2 - 92) / reel.step - 1));
        reel.tick(dt);
        const places = [-2, -1, 1, 2].filter((n) => Math.abs(n) <= reel.sides);
        if (rowSides !== reel.sides) {
          rowSides = reel.sides;
          sim.rowOut(places.map((n) => ({ id: `row${n}`, ...look(reel.middle + n) })));
        }
        // sliding past somebody makes that one him, and brings a new face in at the far end
        const fresh = new Set<string>();
        while (reel.middle !== Math.round(reel.pos)) {
          const dir = reel.pos > reel.middle ? 1 : -1;
          reel.middle += dir;
          since = now;
          const back = sim.rowTurn(dir, look(reel.middle + dir * reel.sides));
          if (back) fresh.add(back.id);
        }
        for (const n of places) {
          const a = reel.at(n + reel.middle - reel.pos);
          sim.place(`row${n}`, cx + a.x, cy + a.drop * 2 * R, R * a.size, fresh.has(`row${n}`));
        }
        const a = reel.at(reel.middle - reel.pos);
        sim.setHome(cx + a.x, cy + a.drop * 2 * R, R * a.size, first);
        if (reel.who() !== told && now - since > 160) {
          told = reel.who();
          handsRef.current.turn(ROLES[told]!);
        }
      }
      first = false;
      lay();
    };

    const down = (e: PointerEvent) => {
      if (!sim.down(e.clientX, e.clientY)) return;
      el.setPointerCapture(e.pointerId);
      el.style.cursor = "grabbing";
      e.preventDefault();
    };
    const move = (e: PointerEvent) => {
      sim.point(e.clientX, e.clientY);
      if (!el.hasPointerCapture(e.pointerId)) el.style.cursor = sim.hit(e.clientX, e.clientY) ? "grab" : "";
    };
    const up = (e: PointerEvent) => {
      sim.up();
      el.style.cursor = sim.hit(e.clientX, e.clientY) ? "grab" : "";
    };
    // A finger that lands on him pulls him instead of scrolling the page.
    const touch = (e: TouchEvent) => {
      const t = e.touches[0];
      if (t && sim.hit(t.clientX, t.clientY)) e.preventDefault();
    };
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    el.addEventListener("touchstart", touch, { passive: false });
    window.addEventListener("pointermove", move);
    window.addEventListener("resize", size);

    let raf = 0, last = performance.now();
    const frame = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      slow = now - last > 34 ? slow + 1 : Math.max(0, slow - 0.5);
      if (slow > 24 && sharp > 0.6) {
        sharp = Math.max(0.6, sharp * 0.8);
        slow = 0;
        size();
      }
      place(dt, now);
      sim.step(dt);
      last = now;
      renderer.draw(sim, w, h, dpr);
      for (const [id, plate] of plates.current) {
        const b = sim.find(id);
        if (b) plate.style.transform = `translate3d(${b.x}px, ${b.y + b.r + 2}px, 0)`;
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(warm);
      clearTimeout(cheer);
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
      el.removeEventListener("touchstart", touch);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("resize", size);
      simRef.current = null;
      snd.dispose();
      renderer.dispose();
    };
  }, [setBroken, simRef, reel, list]);

  useEffect(() => {
    if (where.current === "who") return;
    simRef.current?.shape(CORE, moldIndex(mold));
    simRef.current?.paint(CORE, LIT[flavour]);
  }, [mold, flavour, simRef]);
  useEffect(() => {
    for (const p of pieces) {
      simRef.current?.shape(p.id, moldIndex(p.role?.mold));
      simRef.current?.paint(p.id, LIT[p.role?.flavour ?? "strawberry"]);
    }
  }, [pieces, simRef]);
  useEffect(() => {
    sounds.current?.set(sound);
  }, [sound]);

  return (
    <>
      <canvas className="set" ref={canvas} aria-hidden="true" />
      {pieces.map((p) => (
        <button
          key={p.id}
          type="button"
          className="plate"
          aria-pressed={picked === p.id}
          ref={(node) => {
            if (node) plates.current.set(p.id, node);
            else plates.current.delete(p.id);
          }}
          onClick={() => hands.tap(p.id)}
        >
          <b>{p.role?.word ?? "Jellico"}</b>
        </button>
      ))}
      {teamOut &&
        MATES.map((m, i) => (
          <p
            key={m.id}
            className="plate mate"
            ref={(node) => {
              if (node) plates.current.set(m.id, node);
              else plates.current.delete(m.id);
            }}
          >
            <b style={{ animationDelay: `${0.8 + i * 0.12}s` }}>
              {m.role.word}
              <span>{m.doing}</span>
            </b>
          </p>
        ))}
    </>
  );
}
