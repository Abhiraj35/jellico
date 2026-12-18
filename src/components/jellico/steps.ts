/** Which step of "He splits" shows, from how far the visitor has scrolled through it (0 to 1). */
export const teamStep = (through: number): 0 | 1 | 2 => (through < 0.24 ? 0 : through < 0.72 ? 1 : 2);
