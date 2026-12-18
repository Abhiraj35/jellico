import { useEffect, useRef } from "react";

/** The big word on the wall behind him, grown to fill the room it has. */
export function Wall({ word, on = true }: { word: string; on?: boolean }) {
  const box = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = box.current;
    const text = el?.firstElementChild as HTMLElement | null;
    if (!el || !text) return;
    let live = true;
    const fit = () => {
      if (!live) return;
      text.style.fontSize = "100px";
      const wide = text.offsetWidth, tall = text.offsetHeight;
      if (wide && tall) text.style.fontSize = `${Math.floor(100 * Math.min(el.clientWidth / wide, el.clientHeight / tall))}px`;
    };
    fit();
    const watch = new ResizeObserver(fit);
    watch.observe(el);
    void document.fonts.ready.then(fit);
    return () => {
      live = false;
      watch.disconnect();
    };
  }, [word]);
  return (
    <i ref={box} className={on ? "wall on" : "wall"} aria-hidden="true">
      <span key={word}>{word}</span>
    </i>
  );
}
