import { describe, expect, it } from "vitest";

import { DAY, SCENES } from "@/components/jellico/content";
import { roleName } from "@/components/jellico/words";

describe("his day", () => {
  it("he is a lawyer at 9, an accountant at 11, a support agent at 2 and a teacher at 6", () => {
    const day = DAY.map((step, i) => [step.time, roleName(SCENES[`day-${i + 1}`]!.role!), SCENES[`day-${i + 1}`]!.word]);
    expect(day).toEqual([
      ["9 am", "lawyer", "9 am"],
      ["11 am", "accountant", "11 am"],
      ["2 pm", "support agent", "2 pm"],
      ["6 pm", "teacher", "6 pm"],
    ]);
  });
});
