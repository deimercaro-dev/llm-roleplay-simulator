import { useCallback, useState } from "react";
import { readPref, writePref } from "../ui/prefs.ts";

export const VIEWS = ["speaker", "gallery", "table"] as const;
export type CallView = (typeof VIEWS)[number];

/** Renamed when the default moved to the speaker view, so everyone sees it once. */
const KEY = "sim.call.layout";

const load = (): CallView => readPref(KEY, VIEWS, "speaker");
const save = (view: CallView) => writePref(KEY, view);

export function nextView(view: CallView): CallView {
  return VIEWS[(VIEWS.indexOf(view) + 1) % VIEWS.length] ?? "speaker";
}

/** The call layout, remembered between calls on this device. */
export function useCallView(): [CallView, () => void] {
  const [view, setView] = useState<CallView>(load);
  const cycle = useCallback(() => {
    setView((v) => {
      const next = nextView(v);
      save(next);
      return next;
    });
  }, []);
  return [view, cycle];
}

/**
 * The gallery grid that makes tiles as large as possible for `n` participants in a
 * `width`×`height` box, keeping tiles at `aspect` (width / height).
 */
export function galleryGrid(
  n: number,
  width: number,
  height: number,
  gap: number,
  aspect = 4 / 3,
): { cols: number; tileW: number; tileH: number } {
  let best = { cols: 1, tileW: 0, tileH: 0 };
  for (let cols = 1; cols <= Math.max(1, n); cols++) {
    const rows = Math.ceil(n / cols);
    const byWidth = (width - gap * (cols - 1)) / cols;
    const byHeight = ((height - gap * (rows - 1)) / rows) * aspect;
    const tileW = Math.max(0, Math.floor(Math.min(byWidth, byHeight)));
    if (tileW > best.tileW) best = { cols, tileW, tileH: Math.floor(tileW / aspect) };
  }
  return best;
}

export interface TileBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * A group picture for `n` people: the first one large, up to three beside them (four when
 * that leaves nobody alone underneath) and the rest in a row below. `unit` is the height
 * of a small tile.
 */
export function mosaic(
  n: number,
  width: number,
  unit: number,
  gap: number,
): { tiles: TileBox[]; height: number } {
  if (n <= 0 || width <= 0) return { tiles: [], height: 0 };
  const top = unit * 2 + gap;
  if (n === 1) return { tiles: [{ x: 0, y: 0, w: width, h: top }], height: top };
  const half = (width - gap) / 2;
  const quarter = (half - gap) / 2;
  const beside = Math.min(n - 1, n === 5 ? 4 : 3);
  const tiles: TileBox[] = [{ x: 0, y: 0, w: half, h: top }];
  const cell = (row: number, col: number, wide: boolean): TileBox => ({
    x: half + gap + col * (quarter + gap),
    y: row * (unit + gap),
    w: wide ? half : quarter,
    h: unit,
  });
  if (beside === 1) tiles.push({ x: half + gap, y: 0, w: half, h: top });
  else if (beside === 2) tiles.push(cell(0, 0, true), cell(1, 0, true));
  else if (beside === 3) tiles.push(cell(0, 0, true), cell(1, 0, false), cell(1, 1, false));
  else tiles.push(cell(0, 0, false), cell(0, 1, false), cell(1, 0, false), cell(1, 1, false));

  const below = n - 1 - beside;
  const w = (width - gap * (below - 1)) / below;
  for (let i = 0; i < below; i++) tiles.push({ x: i * (w + gap), y: top + gap, w, h: unit });
  return { tiles, height: below ? top + gap + unit : top };
}
