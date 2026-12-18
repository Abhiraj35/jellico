import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type RefObject } from "react";

import { Blob } from "./Blob";
import { ROLES, WHO } from "./content";
import { Goo } from "./Goo";
import type { Reel } from "./stage/reel";
import { useJellico } from "./state";
import { Wall } from "./Wall";
import { articleFor, roleName } from "./words";

/** In this section he moves on to the next job by himself this often. */
const NEXT_EVERY_MS = 2600;

/** Lets a finger, a mouse or a sideways scroll slide the row along. */
function useSwipe(list: RefObject<HTMLUListElement | null>, reel: Reel, touched: () => void) {
  useEffect(() => {
    const el = list.current;
    if (!el) return;
    const stop = new AbortController();
    const on = { signal: stop.signal };
    let drag: { id: number; x: number; from: number; pos: number; moving: boolean } | null = null;
    let trail: { t: number; x: number }[] = [];
    let ended = -1000;

    el.addEventListener("pointerdown", (e) => {
      if (e.button !== 0) return;
      drag = { id: e.pointerId, x: e.clientX, from: 0, pos: 0, moving: false };
      trail = [];
    }, on);
    el.addEventListener("pointermove", (e) => {
      if (drag?.id !== e.pointerId) return;
      if (!drag.moving) {
        if (Math.abs(e.clientX - drag.x) < 7) return;
        drag = { ...drag, x: e.clientX, from: Math.round(reel.pos), pos: reel.pos, moving: true };
        el.setPointerCapture(e.pointerId);
        el.classList.add("held");
        touched();
      }
      trail.push({ t: e.timeStamp, x: e.clientX });
      while (e.timeStamp - (trail[0]?.t ?? e.timeStamp) > 90) trail.shift();
      reel.push(drag.pos - (e.clientX - drag.x) / reel.step);
    }, on);
    const end = (e: PointerEvent) => {
      if (drag?.id !== e.pointerId) return;
      const { moving, from } = drag;
      const first = trail[0], last = trail.at(-1);
      drag = null;
      el.classList.remove("held");
      if (!moving) return;
      ended = e.timeStamp;
      const flick = first && last && last.t - first.t > 12 && e.timeStamp - last.t < 60;
      reel.release(from, flick ? (first.x - last.x) / reel.step / ((last.t - first.t) / 1000) : 0);
    };
    el.addEventListener("pointerup", end, on);
    el.addEventListener("pointercancel", end, on);
    // letting go after a swipe must not count as pressing whoever was under the finger
    el.addEventListener("click", (e) => {
      if (e.timeStamp - ended < 80) {
        e.preventDefault();
        e.stopPropagation();
      }
    }, { ...on, capture: true });

    let idle = 0, from = 0;
    el.addEventListener("wheel", (e) => {
      if (e.ctrlKey || Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault();
      touched();
      if (idle) clearTimeout(idle);
      else from = Math.round(reel.pos);
      reel.push(reel.pos + (e.deltaX * (e.deltaMode === 1 ? 34 : 1)) / reel.step);
      idle = window.setTimeout(() => {
        idle = 0;
        reel.release(from);
      }, 120);
    }, { ...on, passive: false });

    return () => {
      stop.abort();
      clearTimeout(idle);
    };
  }, [list, reel, touched]);
}

export function Who() {
  const { role, auto, broken, section, reel, list, sim, hands } = useJellico();
  // Once somebody takes the row in hand, he stops moving on by himself.
  const [touched, setTouched] = useState(false);
  const touch = useCallback(() => setTouched(true), []);
  const away = useRef(true);
  const shown = role?.does ? role : ROLES[0]!;
  const at = ROLES.indexOf(shown);
  const name = roleName(shown);
  useSwipe(list, reel, touch);

  useEffect(() => {
    if (!auto || touched || broken || section !== "who") return;
    const id = setInterval(() => {
      if (!document.hidden && away.current) reel.go(1);
    }, NEXT_EVERY_MS);
    return () => clearInterval(id);
  }, [auto, touched, broken, section, reel, at]);

  // Arrow keys move the row, and the keyboard's place moves with it.
  useEffect(() => {
    const ul = list.current;
    if (ul?.contains(document.activeElement)) ul.querySelector<HTMLElement>("[aria-current]")?.focus({ preventScroll: true });
  }, [at, list]);

  const step = (by: number) => {
    touch();
    if (broken) hands.turn(ROLES[(at + by + ROLES.length) % ROLES.length]!);
    else reel.go(by);
  };
  const keys = (e: KeyboardEvent) => {
    const by = e.key === "ArrowLeft" ? -1 : e.key === "ArrowRight" ? 1 : 0;
    if (!by) return;
    e.preventDefault();
    step(by);
  };

  return (
    <section className="who" id="who">
      <h2>{WHO.title}</h2>
      <div
        className="reel"
        role="group"
        aria-roledescription="carousel"
        aria-label={WHO.row}
        onKeyDown={keys}
        onPointerEnter={() => (away.current = false)}
        onPointerLeave={() => (away.current = true)}
      >
        <div className="room">
          <Wall word={shown.word} on={section === "who"} />
          <Blob />
        </div>
        <ul ref={list} className={section === "who" ? "out" : undefined}>
          {ROLES.map((r, i) => (
            <li key={r.word}>
              <button
                type="button"
                tabIndex={i === at ? 0 : -1}
                aria-current={i === at || undefined}
                onClick={() => {
                  touch();
                  if (broken) hands.turn(r);
                  else if (i === at) sim.current?.hop();
                  else reel.goTo(i);
                }}
              >
                <span>{r.word}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
      <div className="told">
        <button type="button" className="arrow" aria-label={WHO.before} onClick={() => step(-1)}>
          <Goo dark />
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M14.5 6l-6 6 6 6" />
          </svg>
        </button>
        <p className="does" key={shown.word} aria-live={auto && !touched ? "off" : "polite"}>
          As {articleFor(name)} <b>{name}</b>, he {shown.does}
        </p>
        <button type="button" className="arrow" aria-label={WHO.next} onClick={() => step(1)}>
          <Goo dark />
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M9.5 6l6 6-6 6" />
          </svg>
        </button>
      </div>
      <p className="more">
        {broken ? WHO.pick : WHO.swipe}, or{" "}
        <a
          href="#be"
          onClick={() => setTimeout(() => document.getElementById("role")?.focus({ preventScroll: true }), 900)}
        >
          {WHO.own}
        </a>
        .
      </p>
    </section>
  );
}
