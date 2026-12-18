import { afterEach, describe, expect, it, vi } from "vitest";

import {
  attachJellyPills,
  findPill,
  makeSpring,
  PILL_SELECTOR,
  pointerPose,
  sizeTilt,
  squishScale,
  stepSpring,
} from "@/components/jellico/jelly";

function fakeRaf() {
  let next = 1;
  let time = performance.now();
  const queue = new Map<number, FrameRequestCallback>();
  const raf = vi.fn((cb: FrameRequestCallback) => {
    const id = next++;
    queue.set(id, cb);
    return id;
  });
  const cancel = vi.fn((id: number) => {
    queue.delete(id);
  });
  vi.stubGlobal("requestAnimationFrame", raf);
  vi.stubGlobal("cancelAnimationFrame", cancel);
  return {
    raf,
    cancel,
    advance(ms = 16, frames = 1) {
      for (let i = 0; i < frames; i++) {
        time += ms;
        const running = [...queue.values()];
        queue.clear();
        for (const cb of running) cb(time);
      }
    },
  };
}

function box(width = 100, height = 50) {
  return {
    left: 0,
    top: 0,
    width,
    height,
    right: width,
    bottom: height,
    x: 0,
    y: 0,
    toJSON: () => ({}),
  } as DOMRect;
}

function pointer(type: string, target: EventTarget, x: number, y: number) {
  target.dispatchEvent(
    new MouseEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y, button: 0 }),
  );
}

afterEach(() => {
  document.body.innerHTML = "";
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("the jelly springs", () => {
  it("overshoots and then settles like jelly", () => {
    const spring = makeSpring(0);
    let peak = 0;
    for (let i = 0; i < 240; i++) {
      stepSpring(spring, 1, 1 / 60, 180, 12);
      peak = Math.max(peak, spring.value);
    }
    expect(peak).toBeGreaterThan(1.05);
    expect(spring.value).toBeCloseTo(1, 2);
    expect(Math.abs(spring.velocity)).toBeLessThan(0.05);
  });

  it("clamps pointer tilt and nudges toward the pointer", () => {
    const right = pointerPose(1, 0, 6, 4);
    expect(right.ry).toBe(4);
    expect(right.rx).toBe(0);
    expect(right.x).toBeGreaterThan(0);
    expect(right.rot).toBeGreaterThan(0);

    const top = pointerPose(0, -2, 6, 4);
    expect(top.rx).toBe(6);
    expect(top.y).toBe(-2.2);
  });

  it("stretches along movement and squashes across it", () => {
    expect(squishScale(0, 0)).toEqual({ sx: 1, sy: 1 });
    const sideways = squishScale(4, 0);
    expect(sideways.sx).toBeGreaterThan(1);
    expect(sideways.sy).toBeLessThan(1);
    const vertical = squishScale(0, 4);
    expect(vertical.sy).toBeGreaterThan(1);
    expect(vertical.sx).toBeLessThan(1);
    expect(squishScale(100, 0).sx).toBeLessThanOrEqual(1.085);
    expect(squishScale(100, 0).sy).toBeGreaterThanOrEqual(0.94);
  });

  it("tilts long pills less around their long axis", () => {
    const narrow = sizeTilt(80, 46);
    const wide = sizeTilt(640, 78);
    expect(wide.y).toBeLessThan(narrow.y);
    expect(wide.x).toBeGreaterThanOrEqual(2.5);
    expect(narrow.y).toBeLessThanOrEqual(6.5);
  });
});

describe("finding pills", () => {
  it("matches the pills, buttons and links in the page", () => {
    const root = document.createElement("div");
    root.className = "jellico";
    root.innerHTML = `
      <header class="nav"><a class="logo" href="#"><span>Jellico</span></a><nav><a href="#">Day</a></nav><a class="cta" href="#">Get</a></header>
      <main><form class="ask"><button class="fat"><span>Swap</span></button></form>
      <div class="answer"><h3><button>Question</button></h3></div>
      <button class="arrow"><svg><path /></svg></button>
      <div class="reel"><ul><li><button>Writer</button></li></ul></div></main>
      <button class="plate"><b>Actor</b></button>
      <p class="plate mate">Mate</p>
      <footer><nav><a href="#">Top</a></nav></footer>
      <button id="plain">Plain</button>
    `;
    document.body.appendChild(root);

    const span = root.querySelector(".logo span")!;
    expect(findPill(span, root)).toBe(root.querySelector(".logo"));
    expect(findPill(root.querySelector(".fat span")!, root)).toBe(root.querySelector(".fat"));
    expect(findPill(root.querySelector(".ask")!, root)).toBe(root.querySelector(".ask"));
    expect(findPill(root.querySelector(".answer button")!, root)).toBe(
      root.querySelector(".answer"),
    );
    expect(findPill(root.querySelector(".arrow svg")!, root)).toBe(root.querySelector(".arrow"));
    expect(findPill(root.querySelector(".plate")!, root)).toBe(root.querySelector(".plate"));
    expect(findPill(root.querySelector(".plate.mate")!, root)).toBeNull();
    expect(findPill(root.querySelector(".reel button")!, root)).toBeNull();
    expect(findPill(root.querySelector("footer a")!, root)).toBe(root.querySelector("footer a"));
    expect(findPill(root.querySelector("#plain")!, root)).toBeNull();
    expect(findPill(root, root)).toBeNull();

    root.classList.add("broken");
    expect(findPill(root.querySelector(".reel button")!, root)).toBe(
      root.querySelector(".reel button"),
    );
    expect(PILL_SELECTOR).toContain(".broken .reel button");
  });
});

describe("moving the pointer over a pill", () => {
  it("springs the pill under the pointer and lets it settle back", () => {
    const frames = fakeRaf();
    const root = document.createElement("div");
    root.className = "jellico";
    const button = document.createElement("button");
    button.type = "button";
    button.className = "fat";
    button.textContent = "Swap";
    button.getBoundingClientRect = () => box();
    root.appendChild(button);
    document.body.appendChild(root);

    const stop = attachJellyPills(root);
    try {
      pointer("pointermove", button, 90, 40);
      expect(button.classList.contains("jelly-live")).toBe(true);
      frames.advance(16, 24);

      const ry = parseFloat(button.style.getPropertyValue("--jelly-ry"));
      const y = parseFloat(button.style.getPropertyValue("--jelly-y"));
      expect(ry).toBeGreaterThan(0);
      expect(y).toBeGreaterThan(0);
      expect(button.style.getPropertyValue("--jelly-ry")).toMatch(/deg$/);
      expect(button.style.getPropertyValue("--jelly-x")).toMatch(/px$/);

      // Moving off the pill makes it wobble back and then cleans up.
      pointer("pointermove", root, 300, 300);
      frames.advance(16, 240);
      expect(button.classList.contains("jelly-live")).toBe(false);
      expect(button.style.getPropertyValue("--jelly-ry")).toBe("");
      expect(button.style.getPropertyValue("--jelly-x")).toBe("");
    } finally {
      stop();
    }
  });

  it("squashes while pressed and restores on release", () => {
    const frames = fakeRaf();
    const root = document.createElement("div");
    root.className = "jellico";
    const button = document.createElement("button");
    button.className = "fat";
    button.getBoundingClientRect = () => box();
    root.appendChild(button);
    document.body.appendChild(root);

    const stop = attachJellyPills(root);
    try {
      pointer("pointermove", button, 50, 25);
      pointer("pointerdown", button, 50, 25);
      frames.advance(16, 180);
      expect(parseFloat(button.style.getPropertyValue("--jelly-sx"))).toBeLessThan(0.95);
      expect(parseFloat(button.style.getPropertyValue("--jelly-sy"))).toBeLessThan(0.95);

      pointer("pointerup", window, 50, 25);
      frames.advance(16, 180);
      expect(parseFloat(button.style.getPropertyValue("--jelly-sx"))).toBeCloseTo(1, 2);
      expect(parseFloat(button.style.getPropertyValue("--jelly-sy"))).toBeCloseTo(1, 2);
    } finally {
      stop();
    }
  });

  it("cleans up an active pill and its listeners on unmount", () => {
    fakeRaf();
    const root = document.createElement("div");
    root.className = "jellico";
    const button = document.createElement("button");
    button.className = "fat";
    button.getBoundingClientRect = () => box();
    root.appendChild(button);
    document.body.appendChild(root);

    const stop = attachJellyPills(root);
    pointer("pointermove", button, 80, 25);
    expect(button.classList.contains("jelly-live")).toBe(true);
    stop();
    expect(button.classList.contains("jelly-live")).toBe(false);
    expect(button.style.getPropertyValue("--jelly-ry")).toBe("");

    pointer("pointermove", button, 80, 25);
    expect(button.classList.contains("jelly-live")).toBe(false);
  });

  it("does nothing when reduced motion is requested", () => {
    vi.spyOn(window, "matchMedia").mockReturnValue({
      matches: true,
      media: "(prefers-reduced-motion: reduce)",
    } as MediaQueryList);
    const frames = fakeRaf();
    const root = document.createElement("div");
    root.className = "jellico";
    const button = document.createElement("button");
    button.className = "fat";
    button.getBoundingClientRect = () => box();
    root.appendChild(button);
    document.body.appendChild(root);

    const stop = attachJellyPills(root);
    pointer("pointermove", button, 80, 25);
    frames.advance(16, 5);
    expect(button.classList.contains("jelly-live")).toBe(false);
    expect(frames.raf).not.toHaveBeenCalled();
    stop();
  });
});
