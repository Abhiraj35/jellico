import { describe, expect, it } from "vitest";

import { ROLES } from "@/components/jellico/content";
import { MOLD_NAMES, shapeOf } from "@/components/jellico/stage/molds";
import { Reel } from "@/components/jellico/stage/reel";

const settle = (reel: Reel) => {
  for (let i = 0; i < 240; i++) reel.tick(1 / 60);
};

describe("swiping through everybody he can be", () => {
  it("a short swipe moves on by one", () => {
    const reel = new Reel(16);
    reel.start(3);
    reel.push(3.2);
    reel.release(3);
    settle(reel);
    expect(reel.pos).toBe(4);
  });

  it("a tiny nudge springs back", () => {
    const reel = new Reel(16);
    reel.start(3);
    reel.push(3.08);
    reel.release(3);
    settle(reel);
    expect(reel.pos).toBe(3);
  });

  it("a fast flick carries further, but never more than a few", () => {
    const reel = new Reel(16);
    reel.start(0);
    reel.push(0.4);
    reel.release(0, 60);
    settle(reel);
    expect(reel.pos).toBe(3);
  });

  it("the row runs round: after the last one comes the first", () => {
    const reel = new Reel(16);
    reel.start(15);
    reel.go(1);
    settle(reel);
    expect(reel.who(Math.round(reel.pos))).toBe(0);
  });

  it("picking somebody goes the short way round", () => {
    const reel = new Reel(16);
    reel.start(1);
    reel.goTo(15);
    settle(reel);
    expect(reel.pos).toBe(-1);
  });

  it("he is full size in the middle and the others shrink away", () => {
    const reel = new Reel(16);
    expect(reel.at(0).size).toBe(1);
    expect(reel.at(1).size).toBeCloseTo(0.56);
    expect(reel.at(-2).size).toBeCloseTo(0.36);
    expect(reel.at(2.5).size).toBe(0);
    reel.sides = 1;
    expect(reel.at(1).size).toBeCloseTo(0.56);
    expect(reel.at(2).size).toBe(0);
  });
});

describe("shapes", () => {
  it("every job has a shape of its own to turn into", () => {
    for (const role of ROLES) expect(MOLD_NAMES).toContain(role.mold);
    expect(MOLD_NAMES).toContain("question");
  });

  it("every shape is solid in the middle of his eyes and fits inside his box", () => {
    for (const name of MOLD_NAMES) {
      const { dist, eyes } = shapeOf(name);
      let solid = false;
      for (let z = -1; z <= 1; z += 0.05) solid ||= dist(eyes[0] - eyes[2], eyes[1], z) < 0 && dist(eyes[0] + eyes[2], eyes[1], z) < 0;
      expect(solid, name).toBe(true);
      expect(dist(1.3, 1.3, 1.3), name).toBeGreaterThan(0);
    }
  });
});
