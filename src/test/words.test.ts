import { describe, expect, it } from "vitest";

import { articleFor, askLabel, roleFor } from "@/components/jellico/words";

describe("the job box wording", () => {
  it("says 'a' or 'an' the way you would out loud", () => {
    expect(articleFor("writer")).toBe("a");
    expect(articleFor("accountant")).toBe("an");
    expect(articleFor("HR manager")).toBe("an");
    expect(articleFor("ceo")).toBe("a");
    expect(articleFor("unicorn")).toBe("a");
  });

  it("drops its own article when the visitor types one", () => {
    expect(askLabel("", "writer")).toBe("Make him a");
    expect(askLabel("accountant", "writer")).toBe("Make him an");
    expect(askLabel("the best lawyer", "writer")).toBe("Make him");
    expect(askLabel("", "designer", "this one")).toBe("Make this one a");
  });
});

describe("turning a typed job into who he becomes", () => {
  it("recognises listed jobs and their related words", () => {
    expect(roleFor("accountant", "strawberry")?.word).toBe("Accountant");
    expect(roleFor("someone to do my taxes", "strawberry")?.word).toBe("Accountant");
    expect(roleFor("a great lawyer", "strawberry")?.flavour).toBe("cola");
  });

  it("gives an unknown job a new colour, never the one he already has", () => {
    const first = roleFor("beekeeper", "strawberry");
    expect(first).not.toBeNull();
    const again = roleFor("beekeeper", first!.flavour);
    expect(again!.flavour).not.toBe(first!.flavour);
  });

  it("ignores an empty box", () => {
    expect(roleFor("   ", "strawberry")).toBeNull();
  });
});
