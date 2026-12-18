import { describe, expect, it } from "vitest";

import { MAX_PIECES, Sim } from "@/components/jellico/stage/sim";

function ready() {
  const sim = new Sim([1, 0.1, 0.2]);
  sim.setHome(500, 400, 100, true);
  return sim;
}
function run(sim: Sim, seconds: number) {
  for (let i = 0; i < seconds * 60; i++) sim.step(1 / 60);
}
/** Grab him in the middle and drag the pointer away to the given spot. */
function pull(sim: Sim, x: number, y: number) {
  sim.down(sim.core.x, sim.core.y);
  for (let i = 1; i <= 20; i++) {
    sim.point(sim.core.x + ((x - sim.core.x) * i) / 20, sim.core.y + ((y - sim.core.y) * i) / 20);
    sim.step(1 / 60);
  }
  sim.point(x, y);
  run(sim, 0.2);
  sim.up();
  run(sim, 1.5);
}

describe("pulling pieces off him", () => {
  it("a gentle pull leaves him whole", () => {
    const sim = ready();
    pull(sim, 600, 400);
    expect(sim.pieces).toHaveLength(0);
  });

  it("a hard pull takes a piece off and he gets smaller", () => {
    const sim = ready();
    const pinched: string[] = [];
    sim.hooks.pinch = (id) => pinched.push(id);
    pull(sim, 900, 400);
    expect(sim.pieces).toHaveLength(1);
    expect(pinched).toHaveLength(1);
    expect(sim.core.r).toBeLessThan(100);
  });

  it(`never gives up more than ${MAX_PIECES} pieces`, () => {
    const sim = ready();
    for (let i = 0; i < MAX_PIECES + 3; i++) pull(sim, 500 + 380 * Math.cos(i), 400 + 380 * Math.sin(i));
    expect(MAX_PIECES).toBe(6);
    expect(sim.pieces).toHaveLength(6);
  });

  it("a piece dropped back on him melts in again", () => {
    const sim = ready();
    const back: string[] = [];
    sim.hooks.returned = (id) => back.push(id);
    pull(sim, 900, 400);
    const piece = sim.pieces[0]!;
    sim.down(piece.x, piece.y);
    sim.point(sim.core.x + 20, sim.core.y);
    run(sim, 1);
    sim.up();
    run(sim, 2);
    expect(sim.pieces).toHaveLength(0);
    expect(back).toEqual([piece.id]);
    expect(sim.core.r).toBeCloseTo(100, 0);
  });

  it("a quick press without dragging counts as a poke", () => {
    const sim = ready();
    const taps: string[] = [];
    sim.hooks.tap = (id) => taps.push(id);
    sim.down(500, 400);
    sim.step(1 / 60);
    sim.up();
    expect(taps).toEqual(["jellico"]);
  });
});

describe("the row of jobs", () => {
  const row = (sim: Sim) =>
    sim.rowOut([-2, -1, 1, 2].map((place) => ({ id: `row${place}`, mold: place + 10, col: [1, 1, 1] })));

  it("sliding on by one makes the next one him, and a new face joins the far end", () => {
    const sim = ready();
    row(sim);
    sim.rowTurn(1, { mold: 13, col: [0, 0, 1] });
    expect(sim.core.moldTo).toBe(11);
    expect(sim.find("row-1")?.moldTo).toBe(0);
    expect(sim.find("row2")?.moldTo).toBe(13);
    expect(sim.mates).toHaveLength(4);
  });

  it("the others in the row do not count as pieces, and melt back into him", () => {
    const sim = ready();
    row(sim);
    expect(sim.pieces).toHaveLength(0);
    sim.rowIn();
    run(sim, 2);
    expect(sim.bodies).toHaveLength(1);
  });
});

describe("the little touches", () => {
  it("a click ripples before changing, then the wave fades away", () => {
    const sim = ready();
    sim.point(520, 390);
    let changes = 0;
    sim.ripple(sim.core.id, () => { changes++; sim.shape(sim.core.id, 1); });
    run(sim, 0.2);
    expect(changes).toBe(0);
    expect(sim.core.moldTo).toBe(0);
    expect(sim.core.ripple).toBeGreaterThan(0);
    expect(sim.core.rippleX).toBeCloseTo(0.2);
    run(sim, 0.12);
    expect(changes).toBe(1);
    expect(sim.core.moldTo).toBe(1);
    run(sim, 1);
    expect(changes).toBe(1);
    expect(sim.core.ripple).toBe(-1);
  });

  it("rapid clicks replace the pending change rather than queuing several", () => {
    const sim = ready();
    const changes: number[] = [];
    sim.ripple(sim.core.id, () => changes.push(1));
    run(sim, 0.1);
    sim.ripple(sim.core.id, () => changes.push(2));
    run(sim, 0.3);
    expect(changes).toEqual([2]);
  });

  it("reduced motion skips the ripple and changes without delay", () => {
    const sim = ready();
    sim.calm = true;
    let changed = false;
    sim.ripple(sim.core.id, () => { changed = true; });
    expect(changed).toBe(true);
    expect(sim.core.ripple).toBe(-1);
  });

  const run = (sim: Sim, seconds: number) => {
    for (let i = 0; i < seconds * 60; i++) sim.step(1 / 60);
  };

  it("his beads of jelly stay close around him wherever he goes", () => {
    const sim = new Sim([1, 0, 0]);
    sim.setHome(400, 300, 100, true);
    sim.setHome(900, 500, 100);
    run(sim, 4);
    for (const d of sim.drops) {
      const far = Math.hypot(d.x - sim.core.x, d.y - sim.core.y);
      expect(far).toBeLessThan(sim.core.r * 1.7);
      expect(d.r).toBeLessThan(sim.core.r * 0.1);
    }
  });

  it("a mate at work moves, and keeps still for a visitor who asked for less motion", () => {
    const tips = (calm: boolean) => {
      const sim = new Sim([1, 0, 0]);
      sim.calm = calm;
      sim.setHome(400, 300, 100, true);
      sim.rowOut([{ id: "t0", mold: 1, col: [1, 1, 1] }]);
      sim.work("t0", true);
      let most = 0;
      for (let i = 0; i < 180; i++) {
        sim.step(1 / 60);
        most = Math.max(most, Math.abs(sim.find("t0")!.roll));
      }
      return most;
    };
    expect(tips(false)).toBeGreaterThan(0.05);
    expect(tips(true)).toBe(0);
  });

  it("he turns one cartwheel when the job is done and ends upright", () => {
    const sim = new Sim([1, 0, 0]);
    sim.setHome(400, 300, 100, true);
    sim.cheer();
    run(sim, 0.45);
    expect(Math.abs(sim.core.roll)).toBeGreaterThan(1);
    run(sim, 1);
    expect(sim.core.roll).toBe(0);
  });
});
