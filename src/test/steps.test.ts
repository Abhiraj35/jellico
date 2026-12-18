import { describe, expect, it } from "vitest";

import { MATES, SCENES, WISHES } from "@/components/jellico/content";
import { MOLD_NAMES } from "@/components/jellico/stage/molds";
import { teamStep } from "@/components/jellico/steps";

describe("he splits", () => {
  it("scrolling through gives him the job, then splits him, then melts the team back", () => {
    expect([0, 0.2, 0.3, 0.7, 0.8, 1].map(teamStep)).toEqual([0, 0, 1, 1, 2, 2]);
  });

  it("a designer, a writer, a coder and a marketer come off him", () => {
    expect(MATES.map((m) => m.role.word)).toEqual(["Designer", "Writer", "Coder", "Marketer"]);
  });

  it("the page goes pale while he works as a team", () => {
    expect(SCENES["team"]?.flavour).toBe("ice");
  });
});

describe("you stay the boss", () => {
  it("every yes and every no has a reply and a shape he can make", () => {
    for (const wish of WISHES) {
      for (const [, reply, mold] of [wish.yes, wish.no]) {
        expect(reply.length).toBeGreaterThan(0);
        expect(MOLD_NAMES).toContain(mold);
      }
    }
  });
});
