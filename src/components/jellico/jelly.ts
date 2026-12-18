// Pointer-driven jelly wobble for every pill and button on the page.

/** Every interactive pill-like control the little springs should follow. */
export const PILL_SELECTOR = [
  ".nav nav a",
  ".logo",
  ".cta",
  ".fat",
  ".knobs button",
  ".arrow",
  ".answer",
  ".ask",
  "button.plate",
  ".broken .reel button",
  "footer a",
].join(", ");

/** The custom properties the stylesheet reads while an element is live. */
export const JELLY_VARS = [
  "--jelly-x",
  "--jelly-y",
  "--jelly-rx",
  "--jelly-ry",
  "--jelly-rot",
  "--jelly-sx",
  "--jelly-sy",
] as const;

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export type Spring = { value: number; velocity: number; target: number };

export function makeSpring(value: number): Spring {
  return { value, velocity: 0, target: value };
}

/** Advances an underdamped spring with small fixed substeps so it stays stable at any frame rate. */
export function stepSpring(
  spring: Spring,
  target: number,
  dt: number,
  stiffness: number,
  damping: number,
): void {
  spring.target = target;
  const total = clamp(dt, 0, 0.1);
  if (total <= 0) return;
  const steps = Math.max(1, Math.ceil(total * 120));
  const h = total / steps;
  for (let i = 0; i < steps; i++) {
    const accel = (target - spring.value) * stiffness - spring.velocity * damping;
    spring.velocity += accel * h;
    spring.value += spring.velocity * h;
  }
}

/** Long pills tilt less around their long axis so the 3D lean stays flattering. */
export function sizeTilt(width: number, height: number): { x: number; y: number } {
  return {
    x: clamp(6 / Math.sqrt(Math.max(1, height / 90)), 2.5, 6.5),
    y: clamp(6 / Math.sqrt(Math.max(1, width / 220)), 2.5, 6.5),
  };
}

export type PointerPose = { x: number; y: number; rx: number; ry: number; rot: number };

/** Maps the pointer's position inside the pill (both axes -1..1) to a soft tilt and nudge. */
export function pointerPose(nx: number, ny: number, tiltX: number, tiltY: number): PointerPose {
  const x = clamp(nx, -1, 1);
  const y = clamp(ny, -1, 1);
  return {
    x: x * 2.6,
    y: y * 2.2,
    rx: y === 0 ? 0 : -y * tiltX,
    ry: x * tiltY,
    rot: x * 4,
  };
}

/** Fast sideways movement stretches the pill wide while fast vertical movement stretches it tall. */
export function squishScale(vx: number, vy: number): { sx: number; sy: number } {
  const speedX = Math.abs(vx);
  const speedY = Math.abs(vy);
  return {
    sx: clamp(1 + speedX * 0.022 - speedY * 0.011, 0.94, 1.085),
    sy: clamp(1 + speedY * 0.022 - speedX * 0.011, 0.94, 1.085),
  };
}

/** Finds the pill or button an event landed on, optionally only inside the page root. */
export function findPill(target: EventTarget | null, root?: HTMLElement): HTMLElement | null {
  if (!(target instanceof Element)) return null;
  const pill = target.closest<HTMLElement>(PILL_SELECTOR);
  if (!pill || (root && !root.contains(pill))) return null;
  return pill;
}

type JellyItem = {
  el: HTMLElement;
  hovered: boolean;
  pressed: boolean;
  nx: Spring;
  ny: Spring;
  sx: Spring;
  sy: Spring;
  press: Spring;
  targetX: number;
  targetY: number;
  tiltX: number;
  tiltY: number;
};

const POSE_SPRING = 180;
const POSE_DAMPING = 12;
const SQUISH_SPRING = 280;
const SQUISH_DAMPING = 16;
const PRESS_SPRING = 420;
const PRESS_DAMPING = 22;
const PRESS_SCALE = 0.92;

const near = (spring: Spring, valueEps: number, velEps: number) =>
  Math.abs(spring.value - spring.target) < valueEps && Math.abs(spring.velocity) < velEps;

const settled = (item: JellyItem) =>
  near(item.nx, 0.002, 0.02) &&
  near(item.ny, 0.002, 0.02) &&
  near(item.sx, 0.0008, 0.01) &&
  near(item.sy, 0.0008, 0.01) &&
  near(item.press, 0.001, 0.02);

function writePose(el: HTMLElement, pose: PointerPose, sx: number, sy: number) {
  const style = el.style;
  style.setProperty("--jelly-x", `${pose.x.toFixed(2)}px`);
  style.setProperty("--jelly-y", `${pose.y.toFixed(2)}px`);
  style.setProperty("--jelly-rx", `${pose.rx.toFixed(2)}deg`);
  style.setProperty("--jelly-ry", `${pose.ry.toFixed(2)}deg`);
  style.setProperty("--jelly-rot", `${pose.rot.toFixed(2)}deg`);
  style.setProperty("--jelly-sx", sx.toFixed(4));
  style.setProperty("--jelly-sy", sy.toFixed(4));
}

function clearPose(el: HTMLElement) {
  el.classList.remove("jelly-live");
  for (const name of JELLY_VARS) el.style.removeProperty(name);
}

/**
 * Listens for pointer movement inside `root` and springs whichever pill is underneath.
 * Returns a cleanup function that restores every element and removes every listener.
 */
export function attachJellyPills(root: HTMLElement | null): () => void {
  if (!root || typeof window === "undefined") return () => {};
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return () => {};

  const items = new Map<HTMLElement, JellyItem>();
  const offs: Array<() => void> = [];
  let current: HTMLElement | null = null;
  let raf = 0;
  let last = 0;

  const listen = (
    target: EventTarget,
    type: string,
    handler: (event: Event) => void,
    options?: AddEventListenerOptions,
  ) => {
    target.addEventListener(type, handler, options);
    offs.push(() => target.removeEventListener(type, handler, options));
  };

  const itemFor = (el: HTMLElement): JellyItem => {
    let item = items.get(el);
    if (!item) {
      item = {
        el,
        hovered: false,
        pressed: false,
        nx: makeSpring(0),
        ny: makeSpring(0),
        sx: makeSpring(1),
        sy: makeSpring(1),
        press: makeSpring(1),
        targetX: 0,
        targetY: 0,
        tiltX: 6,
        tiltY: 6,
      };
      items.set(el, item);
    }
    return item;
  };

  const drop = (el: HTMLElement) => {
    clearPose(el);
    items.delete(el);
    if (current === el) current = null;
  };

  const ensure = () => {
    if (raf || items.size === 0) return;
    if (!last) last = performance.now();
    raf = requestAnimationFrame(frame);
  };

  const release = (el: HTMLElement) => {
    const item = items.get(el);
    if (!item) return;
    item.hovered = false;
    item.pressed = false;
    if (current === el) current = null;
    ensure();
  };

  const aim = (item: JellyItem, clientX: number, clientY: number) => {
    const rect = item.el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    item.targetX = clamp((clientX - (rect.left + rect.width / 2)) / (rect.width / 2), -1, 1);
    item.targetY = clamp((clientY - (rect.top + rect.height / 2)) / (rect.height / 2), -1, 1);
    const tilt = sizeTilt(rect.width, rect.height);
    item.tiltX = tilt.x;
    item.tiltY = tilt.y;
  };

  const enter = (pill: HTMLElement, event: { clientX: number; clientY: number }) => {
    if (current && current !== pill) release(current);
    current = pill;
    const item = itemFor(pill);
    item.hovered = true;
    pill.classList.add("jelly-live");
    aim(item, event.clientX, event.clientY);
    ensure();
  };

  const onPointerMove = (event: Event) => {
    const e = event as PointerEvent;
    const pill = findPill(e.target, root);
    if (!pill) {
      if (current) release(current);
      return;
    }
    if (pill !== current) enter(pill, e);
    else {
      const item = items.get(pill);
      if (item) {
        aim(item, e.clientX, e.clientY);
        ensure();
      }
    }
  };

  const onPointerDown = (event: Event) => {
    const e = event as PointerEvent;
    if (typeof e.button === "number" && e.button !== 0) return;
    const pill = findPill(e.target, root);
    if (!pill) return;
    if (pill !== current) enter(pill, e);
    const item = items.get(pill);
    if (item) {
      item.pressed = true;
      ensure();
    }
  };

  const onPointerLeave = () => {
    if (current) release(current);
  };

  const unpressAll = () => {
    let changed = false;
    for (const item of items.values()) {
      if (item.pressed) {
        item.pressed = false;
        changed = true;
      }
    }
    if (changed) ensure();
  };

  const onBlur = () => {
    if (current) release(current);
    unpressAll();
  };

  function frame(now: number) {
    raf = 0;
    const dt = last ? clamp((now - last) / 1000, 0.001, 0.032) : 1 / 120;
    last = now;
    let animate = false;

    for (const [el, item] of items) {
      if (!el.isConnected) {
        drop(el);
        continue;
      }
      const nxTarget = item.hovered ? item.targetX : 0;
      const nyTarget = item.hovered ? item.targetY : 0;
      const pressTarget = item.hovered && item.pressed ? PRESS_SCALE : 1;

      stepSpring(item.nx, nxTarget, dt, POSE_SPRING, POSE_DAMPING);
      stepSpring(item.ny, nyTarget, dt, POSE_SPRING, POSE_DAMPING);
      stepSpring(item.press, pressTarget, dt, PRESS_SPRING, PRESS_DAMPING);

      const scale = squishScale(item.nx.velocity, item.ny.velocity);
      stepSpring(item.sx, scale.sx, dt, SQUISH_SPRING, SQUISH_DAMPING);
      stepSpring(item.sy, scale.sy, dt, SQUISH_SPRING, SQUISH_DAMPING);

      const pose = pointerPose(item.nx.value, item.ny.value, item.tiltX, item.tiltY);
      writePose(el, pose, item.sx.value * item.press.value, item.sy.value * item.press.value);

      const atRest = settled(item);
      if (!item.hovered && atRest) drop(el);
      else if (!atRest) animate = true;
    }

    if (animate) raf = requestAnimationFrame(frame);
    else last = 0;
  }

  listen(root, "pointermove", onPointerMove, { passive: true });
  listen(root, "pointerdown", onPointerDown, { passive: true });
  listen(root, "pointerleave", onPointerLeave);
  listen(root, "pointercancel", onPointerLeave);
  listen(window, "pointerup", unpressAll, { passive: true });
  listen(window, "pointercancel", unpressAll, { passive: true });
  listen(window, "blur", onBlur);
  listen(window, "resize", onPointerLeave);
  listen(window, "scroll", onPointerLeave, { passive: true, capture: true });

  return () => {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    for (const off of offs) off();
    offs.length = 0;
    for (const el of [...items.keys()]) clearPose(el);
    items.clear();
    current = null;
    last = 0;
  };
}
