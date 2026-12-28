/**
 * The measurements of the press the projects run on, in pixels. The scroll, the pointer and the picture
 * all need the same sums, so they take them from here. `head` is the strip at the top with the title in it;
 * the paper has the rest.
 */
export type Press = { cols: number; col: number; film: number; words: number; pitch: number; gap: number; roll: number; flat: number; rate: number; head: number; /** the bottom of the stage */ low: number; /** where the middle of the first sheet rests: just under the fold */ rest: number };
export function press(w: number, h: number): Press {
  const hand = w <= 760, tall = w / h < 0.9, one = hand || tall;
  const head = hand ? 124 : Math.max(176, h * 0.25), room = h - head;
  const cols = one ? 1 : 2, col = hand ? w * 0.9 : tall ? w * 0.8 : Math.min(w * 0.39, room * 1.2), film = col * 0.625, words = col * (one ? 0.2 : 0.165);
  const roll = room * (one ? 0.14 : 0.18);
  const flat = room / 2 - roll * (one ? 1.15 : 1.3);
  return { cols, col, film, words, pitch: film + words + (one ? 40 : h * 0.085), gap: w * 0.034, roll, flat, rate: one ? 1.25 : 1.1, head, low: room / 2, rest: Math.max(0, flat - film / 2 - roll * 0.28) };
}
