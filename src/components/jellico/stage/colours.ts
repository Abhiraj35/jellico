import type { Tint } from "../content";
import type { Rgb } from "./sim";

// How each flavour looks with light inside it (linear colour, as the shader wants it).
export const LIT: Record<Tint, Rgb> = {
  strawberry: [1, 0.1, 0.2],
  orange: [1, 0.36, 0.03],
  lemon: [1, 0.62, 0.03],
  lime: [0.42, 0.9, 0.06],
  blueberry: [0.07, 0.42, 1],
  grape: [0.55, 0.15, 1],
  cola: [0.8, 0.3, 0.08],
  mint: [0.02, 0.52, 0.4],
  ice: [0.07, 0.42, 1],
};
