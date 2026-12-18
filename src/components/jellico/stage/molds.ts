// Every shape he can take, built from a few soft solids (measured in body radii, y up, z towards you).
// The numbers follow the reference site's shapes. Nothing here draws: it only answers "how far is this point from the shape?".
export type V3 = [number, number, number];
export type Part = {
  t: "ball" | "egg" | "box" | "rod" | "ring" | "disc" | "poly";
  p?: number[]; a?: number[]; b?: number[]; s?: number[]; rot?: number[]; pts?: number[][];
  r?: number; r2?: number; w?: number; h?: number; e?: number; z?: number;
  /** How softly this part melts into the ones before it. */
  k?: number;
  /** Carved out of the shape instead of added to it. */
  cut?: boolean;
};
export type Mold = { parts: Part[]; /** Where his eyes go: x, y, half the gap between them. */ face?: number[]; raw?: boolean };

export const MOLDS = {
  ball: {raw:true,face:[0,.1,.27],parts:[{t:"egg",p:[0,0,0],s:[1.02,1,.95]}]},
  pencil: {face:[.07,.24,.13],parts:[{t:"rod",a:[.34,.86,0],b:[-.2,-.38,0],r:.3,k:.04},{t:"rod",a:[-.2,-.38,0],b:[-.52,-1.12,0],r:.3,r2:.05,k:.06},{t:"ring",p:[.26,.67,0],r:.3,w:.055,rot:[90,0,-23.5],cut:true,k:.04},{t:"ring",p:[-.2,-.38,0],r:.31,w:.04,rot:[90,0,-23.5],cut:true,k:.04}]},
  nib: {face:[.2,.3,.16],parts:[{t:"poly",h:.23,e:.15,pts:[[-.636,-1.018],[-.297,-.758],[.093,-.53],[.462,-.336],[.615,-.148],[.702,.293],[-.045,.759],[-.403,.488],[-.505,.268],[-.517,-.148],[-.551,-.599]]},{t:"box",p:[.435,.695,0],s:[.52,.2,.28],e:.11,k:.03,rot:[0,0,-32]},{t:"rod",a:[-.106,-.17,-.5],b:[-.106,-.17,.5],r:.15,cut:true,k:.05},{t:"box",p:[-.392,-.628,.16],s:[.04,.5,.16],e:.02,cut:true,k:.03,rot:[0,0,-32]}]},
  magnifier: {face:[-.2,.42,.27],parts:[{t:"ring",p:[-.2,.36,0],r:.62,w:.17},{t:"disc",p:[-.2,.36,0],r:.6,h:.15,e:.12,k:.1},{t:"rod",a:[.3,-.18,0],b:[.8,-.82,0],r:.15,r2:.2}]},
  code: {face:[0,.06,.2],parts:[{t:"rod",a:[-.62,.62,0],b:[-1.12,.02,0],r:.17,k:.04},{t:"rod",a:[-1.12,.02,0],b:[-.62,-.6,0],r:.17,k:.04},{t:"rod",a:[.62,.62,0],b:[1.12,.02,0],r:.17,k:.04},{t:"rod",a:[1.12,.02,0],b:[.62,-.6,0],r:.17,k:.04},{t:"egg",p:[0,0,0],s:[.5,.56,.34],k:.2}]},
  headset: {face:[0,.06,.24],parts:[{t:"ring",p:[0,.06,0],r:.86,w:.11},{t:"box",p:[0,-.9,0],s:[1.3,.86,.6],e:.02,cut:true,k:.04},{t:"egg",p:[0,-.04,0],s:[.68,.7,.46],k:.03},{t:"disc",p:[-.86,-.04,0],r:.34,h:.17,e:.11,rot:[0,90,0],k:.05},{t:"disc",p:[.86,-.04,0],r:.34,h:.17,e:.11,rot:[0,90,0],k:.05},{t:"rod",a:[-.9,-.26,.06],b:[-.7,-.62,.34],r:.07,k:.04},{t:"rod",a:[-.7,-.62,.34],b:[-.26,-.6,.6],r:.07,k:.03},{t:"egg",p:[-.18,-.57,.62],s:[.17,.12,.12],k:.03}]},
  megaphone: {face:[.4,.2,.18],parts:[{t:"rod",a:[-.72,.02,0],b:[.46,.22,0],r:.22,r2:.66},{t:"egg",p:[1.06,.32,0],s:[.4,.62,.62],rot:[0,0,9.6],cut:true,k:.08},{t:"rod",a:[-.36,-.1,0],b:[-.22,-.82,0],r:.16,k:.06},{t:"ball",p:[-.84,0,0],r:.26,k:.06}]},
  chart: {face:[.74,.5,.13],parts:[{t:"box",p:[-.74,-.52,0],s:[.27,.4,.27],e:.12,k:.02},{t:"box",p:[0,-.24,0],s:[.27,.68,.27],e:.12,k:.02},{t:"box",p:[.74,.08,0],s:[.27,1,.27],e:.12,k:.02},{t:"box",p:[0,-.86,0],s:[1.06,.1,.3],e:.09,k:.06}]},
  scales: {face:[0,.6,.14],parts:[{t:"rod",a:[0,.7,0],b:[0,-.82,0],r:.13},{t:"ball",p:[0,.62,0],r:.34,k:.08},{t:"rod",a:[-.82,.56,0],b:[.82,.56,0],r:.1,k:.06},{t:"rod",a:[-.82,.5,0],b:[-.82,-.06,0],r:.055,k:.03},{t:"rod",a:[.82,.5,0],b:[.82,-.06,0],r:.055,k:.03},{t:"egg",p:[-.82,-.2,0],s:[.42,.2,.38],k:.04},{t:"egg",p:[.82,-.2,0],s:[.42,.2,.38],k:.04},{t:"box",p:[0,-.9,0],s:[.52,.12,.36],e:.1,k:.08}]},
  cap: {face:[0,-.2,.2],parts:[{t:"rod",a:[0,.14,0],b:[0,-.36,0],r:.56,r2:.64},{t:"box",p:[0,-.98,0],s:[1,.42,1],e:.02,cut:true,k:.12},{t:"poly",p:[0,.48,0],pts:[[0,1.1],[1.1,0],[0,-1.1],[-1.1,0]],h:.1,e:.08,rot:[-74,0,0],k:.05},{t:"egg",p:[0,.6,.03],s:[.13,.08,.13],k:.03},{t:"rod",a:[0,.62,.04],b:[.84,.5,.2],r:.055,k:.03},{t:"rod",a:[.84,.5,.22],b:[.88,-.12,.26],r:.06,k:.02},{t:"rod",a:[.88,-.1,.26],b:[.89,-.4,.26],r:.09,r2:.15,k:.03}]},
  phone: {face:[-.24,-.24,.14],parts:[{t:"rod",a:[-.66,.62,0],b:[-.56,.16,0],r:.25},{t:"rod",a:[-.56,.16,0],b:[-.25,-.25,0],r:.25,r2:.28,k:.05},{t:"rod",a:[-.25,-.25,0],b:[.16,-.56,0],r:.28,r2:.25,k:.05},{t:"rod",a:[.16,-.56,0],b:[.62,-.66,0],r:.25,k:.05},{t:"box",p:[-.42,.78,0],s:[.4,.27,.33],e:.16,rot:[0,0,-14],k:.07},{t:"box",p:[.78,-.42,0],s:[.27,.4,.33],e:.16,rot:[0,0,14],k:.07}]},
  people: {face:[0,.4,.15],parts:[{t:"egg",p:[0,-.62,0],s:[.68,.62,.44]},{t:"egg",p:[-.8,-.6,-.16],s:[.46,.48,.34],k:.02},{t:"egg",p:[.8,-.6,-.16],s:[.46,.48,.34],k:.02},{t:"box",p:[0,-1.2,0],s:[1.5,.42,1],e:.02,cut:true,k:.1},{t:"ball",p:[0,.4,0],r:.46,k:.02},{t:"ball",p:[-.8,.14,-.16],r:.31,k:.02},{t:"ball",p:[.8,.14,-.16],r:.31,k:.02}]},
  calculator: {face:[0,.54,.22],parts:[{t:"box",p:[0,0,0],s:[.74,1,.22],e:.14},{t:"box",p:[0,.54,.3],s:[.54,.27,.13],e:.08,cut:true,k:.05},{t:"egg",p:[-.4,.04,.2],s:[.145,.125,.12],k:.02},{t:"egg",p:[-.4,-.3,.2],s:[.145,.125,.12],k:.02},{t:"egg",p:[-.4,-.64,.2],s:[.145,.125,.12],k:.02},{t:"egg",p:[0,.04,.2],s:[.145,.125,.12],k:.02},{t:"egg",p:[0,-.3,.2],s:[.145,.125,.12],k:.02},{t:"egg",p:[0,-.64,.2],s:[.145,.125,.12],k:.02},{t:"egg",p:[.4,.04,.2],s:[.145,.125,.12],k:.02},{t:"egg",p:[.4,-.3,.2],s:[.145,.125,.12],k:.02},{t:"egg",p:[.4,-.64,.2],s:[.145,.125,.12],k:.02}]},
  rocket: {face:[0,.34,.16],parts:[{t:"egg",p:[0,.16,0],s:[.46,1.02,.46]},{t:"poly",h:.1,e:.06,k:.08,pts:[[.3,-.14],[.84,-.6],[.84,-.96],[.28,-.66],[-.28,-.66],[-.84,-.96],[-.84,-.6],[-.3,-.14]]},{t:"rod",a:[0,-.7,0],b:[0,-.92,0],r:.26,r2:.3,k:.05},{t:"ball",p:[0,-1.24,0],r:.2,cut:true,k:.08}]},
  brush: {face:[.2,.28,.12],parts:[{t:"rod",a:[.62,1.06,0],b:[.02,-.12,0],r:.13,r2:.24,k:.04},{t:"egg",p:[-.22,-.56,0],s:[.3,.54,.28],rot:[0,0,-27],k:.06},{t:"ring",p:[-.02,-.17,0],r:.24,w:.045,rot:[90,0,-27],cut:true,k:.04}]},
  calendar: {face:[0,.04,.24],parts:[{t:"box",p:[0,-.12,0],s:[.92,.82,.2],e:.14},{t:"rod",a:[-1,.4,.22],b:[1,.4,.22],r:.07,cut:true,k:.05},{t:"rod",a:[-.44,.58,0],b:[-.44,.94,0],r:.12,k:.04},{t:"rod",a:[.44,.58,0],b:[.44,.94,0],r:.12,k:.04},{t:"box",p:[-.54,-.36,.2],s:[.12,.095,.1],e:.06,k:.02},{t:"box",p:[-.54,-.66,.2],s:[.12,.095,.1],e:.06,k:.02},{t:"box",p:[-.18,-.36,.2],s:[.12,.095,.1],e:.06,k:.02},{t:"box",p:[-.18,-.66,.2],s:[.12,.095,.1],e:.06,k:.02},{t:"box",p:[.18,-.36,.2],s:[.12,.095,.1],e:.06,k:.02},{t:"box",p:[.18,-.66,.2],s:[.12,.095,.1],e:.06,k:.02},{t:"box",p:[.54,-.36,.2],s:[.12,.095,.1],e:.06,k:.02},{t:"box",p:[.54,-.66,.2],s:[.12,.095,.1],e:.06,k:.02}]},
  whistle: {face:[-.26,-.16,.2],parts:[{t:"disc",p:[-.26,-.18,0],r:.64,h:.32,e:.16},{t:"box",p:[.44,.26,0],s:[.72,.2,.3],e:.1,k:.04},{t:"box",p:[.3,.5,0],s:[.13,.2,.5],e:.03,rot:[0,0,-24],cut:true,k:.03},{t:"ring",p:[-.98,.12,0],r:.16,w:.07,k:.03}]},
  question: {face:[.02,.8,.2],parts:[{t:"rod",a:[-.52,.34,0],b:[-.42,.62,0],r:.27,k:.04},{t:"rod",a:[-.42,.62,0],b:[-.16,.79,0],r:.27,k:.04},{t:"rod",a:[-.16,.79,0],b:[.16,.79,0],r:.27,k:.04},{t:"rod",a:[.16,.79,0],b:[.42,.62,0],r:.27,k:.04},{t:"rod",a:[.42,.62,0],b:[.47,.32,0],r:.27,k:.04},{t:"rod",a:[.47,.32,0],b:[.3,.08,0],r:.27,k:.04},{t:"rod",a:[.3,.08,0],b:[.08,-.08,0],r:.27,k:.04},{t:"rod",a:[.08,-.08,0],b:[.02,-.28,0],r:.27,k:.04},{t:"ball",p:[.02,-.92,0],r:.31,k:.02}]},
  // the answers he gives with his whole body
  tick: {face:[-.2,-.5,.17],parts:[{t:"rod",a:[-.82,.06,0],b:[-.22,-.52,0],r:.31},{t:"rod",a:[-.22,-.52,0],b:[.86,.66,0],r:.31,k:.05}]},
  clock: {face:[0,.1,.22],parts:[{t:"disc",p:[0,0,0],r:.76,h:.28,e:.14},{t:"ring",p:[0,0,.3],r:.6,w:.06,cut:true,k:.05},{t:"egg",p:[-.52,.82,0],s:[.3,.22,.24],rot:[0,0,34],k:.05},{t:"egg",p:[.52,.82,0],s:[.3,.22,.24],rot:[0,0,-34],k:.05},{t:"rod",a:[-.42,-.6,0],b:[-.62,-.92,0],r:.12,k:.06},{t:"rod",a:[.42,-.6,0],b:[.62,-.92,0],r:.12,k:.06}]},
  heart: {face:[0,.18,.24],parts:[{t:"poly",pts:[[.0,.333],[.004,.366],[.03,.456],[.094,.576],[.203,.693],[.354,.774],[.53,.793],[.707,.742],[.86,.625],[.964,.459],[1.0,.267],[.964,.067],[.86,-.127],[.707,-.309],[.53,-.479],[.354,-.64],[.203,-.791],[.094,-.927],[.03,-1.036],[.004,-1.108],[.0,-1.133],[-.004,-1.108],[-.03,-1.036],[-.094,-.927],[-.203,-.791],[-.354,-.64],[-.53,-.479],[-.707,-.309],[-.86,-.127],[-.964,.067],[-1.0,.267],[-.964,.459],[-.86,.625],[-.707,.742],[-.53,.793],[-.354,.774],[-.203,.693],[-.094,.576],[-.03,.456],[-.004,.366]],h:.34,e:.3}]},
} satisfies Record<string, Mold>;

export type MoldName = keyof typeof MOLDS;
export const MOLD_NAMES = Object.keys(MOLDS) as MoldName[];
/** The little motion each shape makes while he is working. Shapes not listed bob gently. */
export type Work = "scan" | "scribble" | "spin" | "rock" | "pump" | "hop";
const WORK: Partial<Record<MoldName, Work>> = {
  magnifier: "scan", pencil: "scribble", nib: "scribble", brush: "scribble", code: "pump", chart: "pump", megaphone: "pump",
  headset: "pump", calculator: "pump", whistle: "pump", heart: "pump", scales: "rock", cap: "rock", phone: "rock", clock: "rock",
};
export const workOf = (mold: number): Work => WORK[MOLD_NAMES[mold] ?? "ball"] ?? "hop";

/** The number the physics and the drawing use for a shape. Unknown names stay a plain ball. */
export const moldIndex = (name: string | undefined) => Math.max(MOLD_NAMES.indexOf(name as MoldName), 0);

type Dist = (x: number, y: number, z: number) => number;

/** Soft "either of these" and soft "this but not that". */
const blend = (a: number, b: number, k: number) => {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
};
const carve = (a: number, b: number, k: number) => -blend(-a, b, k);

/** A flat outline given thickness h and rounded edges e. */
const slab = (d: number, z: number, h: number, e: number) => {
  const i = d + e, a = Math.abs(z) - h + e;
  return Math.min(Math.max(i, a), 0) + Math.hypot(Math.max(i, 0), Math.max(a, 0)) - e;
};

/** A rod whose two ends can have different thickness. */
function rod(a: number[], b: number[], r1: number, r2: number): Dist {
  const [ax = 0, ay = 0, az = 0] = a, [bx = 0, by = 0, bz = 0] = b;
  const sx = bx - ax, sy = by - ay, sz = bz - az;
  const l2 = Math.max(sx * sx + sy * sy + sz * sz, 1e-9), rr = r1 - r2, a2 = l2 - rr * rr, il2 = 1 / l2;
  return (x, y, z) => {
    const px = x - ax, py = y - ay, pz = z - az;
    const along = px * sx + py * sy + pz * sz, past = along - l2;
    const cx = px * l2 - sx * along, cy = py * l2 - sy * along, cz = pz * l2 - sz * along;
    const x2 = cx * cx + cy * cy + cz * cz, y2 = along * along * l2, z2 = past * past * l2;
    const k = Math.sign(rr) * rr * rr * x2;
    if (Math.sign(past) * a2 * z2 > k) return Math.sqrt(x2 + z2) * il2 - r2;
    if (Math.sign(along) * a2 * y2 < k) return Math.sqrt(x2 + y2) * il2 - r1;
    return (Math.sqrt(Math.max(x2 * a2 * il2, 0)) + along * rr) * il2 - r1;
  };
}

function outline(pts: number[][]): (x: number, y: number) => number {
  return (x, y) => {
    let best = Infinity, sign = 1;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i, i++) {
      const [ix = 0, iy = 0] = pts[i] ?? [], [jx = 0, jy = 0] = pts[j] ?? [];
      const ex = jx - ix, ey = jy - iy, wx = x - ix, wy = y - iy;
      const t = Math.min(Math.max((wx * ex + wy * ey) / (ex * ex + ey * ey), 0), 1);
      best = Math.min(best, (wx - ex * t) ** 2 + (wy - ey * t) ** 2);
      const above = y >= iy, below = y < jy, left = ex * wy > ey * wx;
      if ((above && below && left) || (!above && !below && !left)) sign = -sign;
    }
    return sign * Math.sqrt(best);
  };
}

function plain(part: Part): Dist {
  const r = part.r ?? 0, e = part.e ?? 0.08, h = part.h ?? 0;
  const [sx = 1, sy = 1, sz = 1] = part.s ?? [];
  switch (part.t) {
    case "ball":
      return (x, y, z) => Math.hypot(x, y, z) - r;
    case "egg":
      return (x, y, z) => {
        const o = Math.hypot(x / sx, y / sy, z / sz);
        const s = Math.hypot(x / (sx * sx), y / (sy * sy), z / (sz * sz));
        return s < 1e-6 ? -Math.min(sx, sy, sz) : (o * (o - 1)) / s;
      };
    case "box":
      return (x, y, z) => {
        const a = Math.abs(x) - sx + e, b = Math.abs(y) - sy + e, c = Math.abs(z) - sz + e;
        return Math.hypot(Math.max(a, 0), Math.max(b, 0), Math.max(c, 0)) + Math.min(Math.max(a, b, c), 0) - e;
      };
    case "rod":
      return rod(part.a ?? [], part.b ?? [], r, part.r2 ?? r);
    case "ring": {
      const w = part.w ?? 0;
      return (x, y, z) => Math.hypot(Math.hypot(x, y) - r, z) - w;
    }
    case "disc":
      return (x, y, z) => slab(Math.hypot(x, y) - r, z, h, e);
    case "poly": {
      const flat = outline(part.pts ?? []), z0 = part.z ?? 0;
      return (x, y, z) => slab(flat(x, y), z - z0, h, e);
    }
  }
}

/** A part moved and turned to where it belongs. */
function placed(part: Part): Dist {
  const d = plain(part);
  const [px = 0, py = 0, pz = 0] = part.t === "rod" ? [] : (part.p ?? []);
  if (!part.rot) return px || py || pz ? (x, y, z) => d(x - px, y - py, z - pz) : d;
  const [rx = 0, ry = 0, rz = 0] = part.rot.map((deg) => (deg * Math.PI) / 180);
  const cx = Math.cos(rx), sx = Math.sin(rx), cy = Math.cos(ry), sy = Math.sin(ry), cz = Math.cos(rz), sz = Math.sin(rz);
  const m = [cz * cy, cz * sy * sx - sz * cx, cz * sy * cx + sz * sx, sz * cy, sz * sy * sx + cz * cx, sz * sy * cx - cz * sx, -sy, cy * sx, cy * cx];
  return (x, y, z) => {
    const a = x - px, b = y - py, c = z - pz;
    return d(m[0]! * a + m[3]! * b + m[6]! * c, m[1]! * a + m[4]! * b + m[7]! * c, m[2]! * a + m[5]! * b + m[8]! * c);
  };
}

function whole(parts: Part[]): Dist {
  const ds = parts.map(placed);
  return (x, y, z) => {
    let d = ds[0]!(x, y, z);
    for (let i = 1; i < ds.length; i++) {
      const part = parts[i]!, k = part.k ?? 0.08, di = ds[i]!(x, y, z);
      d = part.cut ? carve(d, di, k) : blend(d, di, k);
    }
    return d;
  };
}

/** Half the width of the cube a shape is stored in, and how many samples run along each side. */
export const REACH = 1.3;
export const GRID = 64;

export type Shape = {
  /** Distance to the surface at any point, after the shape was centred and sized like the others. */
  dist: Dist;
  /** Eyes: x, y, half the gap between them, radius. */
  eyes: [number, number, number, number];
};

/** Centres a shape and sizes it so every shape holds about the same amount of jelly. */
export function shapeOf(name: MoldName): Shape {
  const mold: Mold = MOLDS[name];
  const raw = whole(mold.parts);
  const face = mold.face ?? [0, 0.1, 0.2];
  let mid: V3 = [0, 0, 0], scale = 1;
  if (!mold.raw) {
    const n = 40, cell = 3.5 / n, lo = [9, 9, 9], hi = [-9, -9, -9];
    let inside = 0;
    for (let k = 0; k < n; k++) for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const c = [-1.75 + (i + 0.5) * cell, -1.75 + (j + 0.5) * cell, -1.75 + (k + 0.5) * cell];
      const d = raw(c[0]!, c[1]!, c[2]!);
      if (d < 0) inside++;
      if (d < cell * 0.5) for (let a = 0; a < 3; a++) {
        lo[a] = Math.min(lo[a]!, c[a]! - Math.max(0, -d));
        hi[a] = Math.max(hi[a]!, c[a]! + Math.max(0, -d));
      } else i += Math.max(0, Math.floor((d * 0.8) / cell) - 1);
    }
    if (inside) {
      mid = [(lo[0]! + hi[0]!) / 2, (lo[1]! + hi[1]!) / 2, (lo[2]! + hi[2]!) / 2];
      const half = Math.max(hi[0]! - lo[0]!, hi[1]! - lo[1]!, hi[2]! - lo[2]!) / 2;
      scale = Math.min(Math.cbrt(3.7 / (inside * cell ** 3)), 1.17 / half);
    }
  }
  const gap = (face[2] ?? 0.2) * scale;
  return {
    dist: (x, y, z) => raw(x / scale + mid[0], y / scale + mid[1], z / scale + mid[2]) * scale,
    eyes: [((face[0] ?? 0) - mid[0]) * scale, ((face[1] ?? 0) - mid[1]) * scale, gap, mold.raw ? 0.125 : Math.min(0.105, gap * 0.42)],
  };
}

/** Samples a shape into a GRID³ block of distances, sampling finely only near the surface. */
export function bake(shape: Shape): Float32Array {
  const N = GRID, vol = new Float32Array(N * N * N), unit = (2 * REACH) / (N - 1);
  const f = (i: number, j: number, k: number) => shape.dist(-REACH + i * unit, -REACH + j * unit, -REACH + k * unit);
  const C = N / 4 + 1, coarse = new Float32Array(C * C * C), near = unit * 4 * 1.75;
  for (let k = 0, at = 0; k < C; k++) for (let j = 0; j < C; j++) for (let i = 0; i < C; i++) coarse[at++] = f(i * 4, j * 4, k * 4);
  for (let k = 0; k < C - 1; k++) for (let j = 0; j < C - 1; j++) for (let i = 0; i < C - 1; i++) {
    const c = (k * C + j) * C + i;
    const v = [c, c + 1, c + C, c + C + 1, c + C * C, c + C * C + 1, c + C * C + C, c + C * C + C + 1].map((n) => coarse[n]!);
    const close = Math.min(...v.map(Math.abs)) < near;
    for (let dk = 0; dk < 4; dk++) for (let dj = 0; dj < 4; dj++) for (let di = 0; di < 4; di++) {
      const x = i * 4 + di, y = j * 4 + dj, z = k * 4 + dk;
      let d: number;
      if (close) d = f(x, y, z);
      else {
        const u = di / 4, w = dj / 4, t = dk / 4;
        const lerp = (a: number, b: number, m: number) => a + (b - a) * m;
        d = lerp(
          lerp(lerp(v[0]!, v[1]!, u), lerp(v[2]!, v[3]!, u), w),
          lerp(lerp(v[4]!, v[5]!, u), lerp(v[6]!, v[7]!, u), w),
          t,
        );
      }
      vol[(z * N + y) * N + x] = d;
    }
  }
  return vol;
}
