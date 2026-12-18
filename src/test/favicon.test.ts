import { describe, expect, it } from "vitest";

import {
  applyFavicon,
  FAVICON_COLOURS,
  faviconDataUrl,
  faviconSvg,
} from "@/components/jellico/favicon";
import { MOLD_NAMES } from "@/components/jellico/stage/molds";

describe("the tab icon", () => {
  it("takes the page's colours", () => {
    const strawberry = faviconSvg("strawberry", "ball");
    const grape = faviconSvg("grape", "ball");
    expect(strawberry).toContain(FAVICON_COLOURS.strawberry.jelly);
    expect(strawberry).toContain(FAVICON_COLOURS.strawberry.milk);
    expect(grape).toContain(FAVICON_COLOURS.grape.jelly);
    expect(grape).not.toBe(strawberry);
  });

  it("takes his current shape", () => {
    const ball = faviconSvg("strawberry", "ball");
    const rocket = faviconSvg("strawberry", "rocket");
    expect(rocket).not.toBe(ball);
    expect(faviconSvg("strawberry", "unknown")).toBe(ball);
  });

  it("draws every shape cleanly", () => {
    for (const flavour of Object.keys(FAVICON_COLOURS) as (keyof typeof FAVICON_COLOURS)[]) {
      for (const mold of MOLD_NAMES) {
        const svg = faviconSvg(flavour, mold);
        expect(svg, `${flavour}/${mold}`).not.toMatch(/NaN|undefined|Infinity/);
        expect(svg).toContain('<rect width="64"');
      }
    }
  });

  it("can be used as the browser icon link", () => {
    expect(faviconDataUrl("lime", "tick")).toMatch(/^data:image\/svg\+xml,/);
  });

  it("updates the page's icon link", () => {
    const old = document.createElement("link");
    old.rel = "icon";
    old.href = "/favicon.svg";
    document.head.appendChild(old);
    applyFavicon("grape", "rocket");
    const links = document.querySelectorAll<HTMLLinkElement>('link[rel="icon"]');
    expect(links).toHaveLength(1);
    expect(links[0]!.href).toBe(faviconDataUrl("grape", "rocket"));
    old.remove();
  });
});
