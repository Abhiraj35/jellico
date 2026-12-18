// Draws the link icon as the same jelly he is on the page: his flavour's colours and his current shape.
import type { Tint } from "./content";
import { MOLDS, type Mold, type MoldName, type Part } from "./stage/molds";

type Palette = { jelly: string; milk: string; ink: string; word: string };

/** Mirrors the colour tokens in src/styles.css and the flavour blocks in src/jellico.css. */
export const FAVICON_COLOURS: Record<Tint, Palette> = {
  strawberry: { jelly: "#ef1f52", milk: "#ff9fb2", ink: "#57061f", word: "#fff1f3" },
  orange: { jelly: "#f76a00", milk: "#ffb066", ink: "#571d00", word: "#fff5ea" },
  lemon: { jelly: "#eaa801", milk: "#ffd14a", ink: "#4a3300", word: "#fffbe8" },
  lime: { jelly: "#4fa800", milk: "#b4e356", ink: "#1d3d00", word: "#f8ffe6" },
  blueberry: { jelly: "#0b7df0", milk: "#8ec5ff", ink: "#052a55", word: "#f1f8ff" },
  ice: { jelly: "#0b7df0", milk: "#ddebfe", ink: "#052a55", word: "#ffffff" },
  grape: { jelly: "#8f35e6", milk: "#c9a2ff", ink: "#2f0c5e", word: "#f8f2ff" },
  cola: { jelly: "#8b3a12", milk: "#dfa27c", ink: "#3d1508", word: "#fff3ea" },
  mint: { jelly: "#03b096", milk: "#7adfc8", ink: "#00382f", word: "#effffb" },
};

const SIZE = 64;
const MIDDLE = SIZE / 2;
const FIT = 44;

const rgb = (hex: string): [number, number, number] => [
  parseInt(hex.slice(1, 3), 16),
  parseInt(hex.slice(3, 5), 16),
  parseInt(hex.slice(5, 7), 16),
];

/** Blends two hex colours, `t` = 0 is a, `t` = 1 is b. */
function mix(a: string, b: string, t: number): string {
  const [ar, ag, ab] = rgb(a);
  const [br, bg, bb] = rgb(b);
  const channel = (x: number, y: number) =>
    Math.round(x + (y - x) * t)
      .toString(16)
      .padStart(2, "0");
  return `#${channel(ar, br)}${channel(ag, bg)}${channel(ab, bb)}`;
}

const n = (v: number) => Number(v.toFixed(1));

type Layout = { cx: number; cy: number; scale: number };

function bounds(mold: Mold): Layout {
  let minX = Infinity,
    minY = Infinity,
    maxX = -Infinity,
    maxY = -Infinity;
  const add = (x0: number, y0: number, x1: number, y1: number) => {
    minX = Math.min(minX, x0);
    minY = Math.min(minY, y0);
    maxX = Math.max(maxX, x1);
    maxY = Math.max(maxY, y1);
  };
  for (const part of mold.parts) {
    if (part.cut) continue;
    const [px = 0, py = 0] = part.t === "rod" ? [] : (part.p ?? []);
    switch (part.t) {
      case "rod": {
        const [ax = 0, ay = 0] = part.a ?? [];
        const [bx = 0, by = 0] = part.b ?? [];
        const r = Math.max(part.r ?? 0, part.r2 ?? 0);
        add(Math.min(ax, bx) - r, Math.min(ay, by) - r, Math.max(ax, bx) + r, Math.max(ay, by) + r);
        break;
      }
      case "ball": {
        const r = part.r ?? 0;
        add(px - r, py - r, px + r, py + r);
        break;
      }
      case "egg": {
        const [sx = 1, sy = 1] = part.s ?? [];
        add(px - sx, py - sy, px + sx, py + sy);
        break;
      }
      case "box": {
        const [sx = 1, sy = 1] = part.s ?? [];
        add(px - sx, py - sy, px + sx, py + sy);
        break;
      }
      case "ring": {
        const r = (part.r ?? 0) + (part.w ?? 0);
        add(px - r, py - r, px + r, py + r);
        break;
      }
      case "disc": {
        const r = part.r ?? 0;
        add(px - r, py - r, px + r, py + r);
        break;
      }
      case "poly": {
        for (const [x = 0, y = 0] of part.pts ?? []) add(px + x, py + y, px + x, py + y);
        break;
      }
    }
  }
  if (!Number.isFinite(minX)) return { cx: 0, cy: 0, scale: FIT / 2 };
  const cx = (minX + maxX) / 2,
    cy = (minY + maxY) / 2;
  const span = Math.max(maxX - minX, maxY - minY, 0.1);
  return { cx, cy, scale: FIT / span };
}

function partMarkup(part: Part, { cx, cy, scale }: Layout, colour: string): string {
  const x = (v: number) => n(MIDDLE + (v - cx) * scale);
  const y = (v: number) => n(MIDDLE - (v - cy) * scale);
  const [px = 0, py = 0] = part.t === "rod" ? [] : (part.p ?? []);
  const centreX = x(px),
    centreY = y(py);
  const rotate = (angle: number) =>
    angle ? ` transform="rotate(${n(-angle)} ${centreX} ${centreY})"` : "";
  const move = rotate(part.rot?.[2] ?? 0);

  switch (part.t) {
    case "rod": {
      const [ax = 0, ay = 0] = part.a ?? [];
      const [bx = 0, by = 0] = part.b ?? [];
      const axp = x(ax),
        ayp = y(ay),
        bxp = x(bx),
        byp = y(by);
      const dx = bxp - axp,
        dy = byp - ayp;
      const len = Math.hypot(dx, dy) || 1;
      const ux = -dy / len,
        uy = dx / len;
      const r1 = (part.r ?? 0) * scale,
        r2 = (part.r2 ?? part.r ?? 0) * scale;
      const points = [
        [axp + ux * r1, ayp + uy * r1],
        [bxp + ux * r2, byp + uy * r2],
        [bxp - ux * r2, byp - uy * r2],
        [axp - ux * r1, ayp - uy * r1],
      ]
        .map(([a, b]) => `${n(a!)},${n(b!)}`)
        .join(" ");
      return `<polygon points="${points}" fill="${colour}"/>`;
    }
    case "ball":
      return `<circle cx="${centreX}" cy="${centreY}" r="${n((part.r ?? 0) * scale)}" fill="${colour}"/>`;
    case "egg": {
      const [sx = 1, sy = 1] = part.s ?? [];
      return `<ellipse cx="${centreX}" cy="${centreY}" rx="${n(sx * scale)}" ry="${n(sy * scale)}" fill="${colour}"${move}/>`;
    }
    case "box": {
      const [sx = 1, sy = 1] = part.s ?? [];
      const w = 2 * sx * scale,
        h = 2 * sy * scale;
      const radius = Math.min((part.e ?? 0) * scale, w / 2, h / 2);
      return `<rect x="${n(centreX - w / 2)}" y="${n(centreY - h / 2)}" width="${n(w)}" height="${n(h)}" rx="${n(radius)}" fill="${colour}"${move}/>`;
    }
    case "ring": {
      const r = (part.r ?? 0) * scale,
        width = Math.max(1.4, 2 * (part.w ?? 0) * scale);
      // A ring turned on its side (the eraser band on a pencil) reads as a bar across the shape.
      if (part.rot?.[0] === 90) {
        return `<line x1="${n(centreX - r)}" y1="${centreY}" x2="${n(centreX + r)}" y2="${centreY}" stroke="${colour}" stroke-width="${n(width)}" stroke-linecap="round"${move}/>`;
      }
      return `<circle cx="${centreX}" cy="${centreY}" r="${n(r)}" fill="none" stroke="${colour}" stroke-width="${n(width)}"${move}/>`;
    }
    case "disc": {
      const r = (part.r ?? 0) * scale,
        h = Math.max(1.4, (part.h ?? 0.1) * scale);
      // Ear cups turned sideways become slim vertical pads.
      if (Math.abs(part.rot?.[1] ?? 0) === 90) {
        return `<rect x="${n(centreX - h)}" y="${n(centreY - r)}" width="${n(2 * h)}" height="${n(2 * r)}" rx="${n(h)}" fill="${colour}"${move}/>`;
      }
      return `<circle cx="${centreX}" cy="${centreY}" r="${n(r)}" fill="${colour}"${move}/>`;
    }
    case "poly": {
      const points = (part.pts ?? [])
        .map(([ax = 0, ay = 0]) => `${x(px + ax)},${y(py + ay)}`)
        .join(" ");
      return `<polygon points="${points}" fill="${colour}"${move}/>`;
    }
  }
}

function eyes(mold: Mold, layout: Layout, colours: Palette): string {
  const [fx = 0, fy = 0.1, gap = 0.2] = mold.face ?? [];
  const { cx, cy, scale } = layout;
  const x = MIDDLE + (fx - cx) * scale;
  const y = MIDDLE - (fy - cy) * scale;
  const apart = Math.max(gap * scale, 3.2);
  const halfW = Math.max(2.1, Math.min(gap * 0.46, 0.14) * scale);
  const halfH = halfW * 1.34;
  return [-1, 1]
    .map(
      (side) =>
        `<ellipse cx="${n(x + side * apart)}" cy="${n(y)}" rx="${n(halfW)}" ry="${n(halfH)}" fill="${colours.ink}"/>` +
        `<circle cx="${n(x + side * apart - halfW * 0.28)}" cy="${n(y - halfH * 0.34)}" r="${n(halfW * 0.3)}" fill="${colours.word}"/>`,
    )
    .join("");
}

export function faviconSvg(flavour: Tint, moldName: string): string {
  const colours = FAVICON_COLOURS[flavour] ?? FAVICON_COLOURS.strawberry;
  const name = (moldName in MOLDS ? moldName : "ball") as MoldName;
  const mold: Mold = MOLDS[name];
  const layout = bounds(mold);
  const shape = mold.parts
    .map((part) => partMarkup(part, layout, part.cut ? colours.milk : "url(#jelly)"))
    .join("");
  const light = mix(colours.jelly, colours.word, 0.5);
  const dark = mix(colours.jelly, colours.ink, 0.28);
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${SIZE} ${SIZE}">` +
    `<defs>` +
    `<linearGradient id="jelly" x1="0" y1="0" x2="0" y2="1">` +
    `<stop offset="0" stop-color="${light}"/><stop offset="0.46" stop-color="${colours.jelly}"/><stop offset="1" stop-color="${dark}"/>` +
    `</linearGradient>` +
    `<clipPath id="shape">${shape}</clipPath>` +
    `</defs>` +
    `<rect width="${SIZE}" height="${SIZE}" rx="15" fill="${colours.milk}"/>` +
    shape +
    `<g clip-path="url(#shape)">` +
    `<ellipse cx="24" cy="17" rx="17" ry="8" fill="${colours.word}" opacity="0.55" transform="rotate(-24 24 17)"/>` +
    `<ellipse cx="48" cy="51" rx="16" ry="5" fill="${colours.ink}" opacity="0.14"/>` +
    `</g>` +
    eyes(mold, layout, colours) +
    `</svg>`
  );
}

export function faviconDataUrl(flavour: Tint, moldName: string): string {
  return `data:image/svg+xml,${encodeURIComponent(faviconSvg(flavour, moldName))}`;
}

/** Points the browser tab's icon at the visitor's current jelly. No-op on the server. */
export function applyFavicon(flavour: Tint, moldName: string): void {
  if (typeof document === "undefined") return;
  let link = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
  if (!link) {
    link = document.createElement("link");
    link.rel = "icon";
    document.head.appendChild(link);
  }
  link.type = "image/svg+xml";
  link.href = faviconDataUrl(flavour, moldName);
}
