import { describe, expect, it } from "vitest";
import { galleryGrid, mosaic, nextView, VIEWS } from "../src/call/views.ts";

describe("nextView", () => {
  it("cycles speaker → gallery → table → speaker", () => {
    expect(VIEWS.map(nextView)).toEqual(["gallery", "table", "speaker"]);
  });
});

describe("galleryGrid", () => {
  it("lays four people out 2×2 in a landscape box", () => {
    expect(galleryGrid(4, 820, 620, 20).cols).toBe(2);
  });

  it("uses one row on a wide, short box and one column on a tall, narrow one", () => {
    expect(galleryGrid(3, 1200, 300, 10).cols).toBe(3);
    expect(galleryGrid(3, 300, 1200, 10).cols).toBe(1);
  });

  it("never makes tiles bigger than the box", () => {
    for (const n of [1, 2, 5, 8]) {
      const g = galleryGrid(n, 640, 480, 12);
      const rows = Math.ceil(n / g.cols);
      expect(g.cols * g.tileW + (g.cols - 1) * 12).toBeLessThanOrEqual(640);
      expect(rows * g.tileH + (rows - 1) * 12).toBeLessThanOrEqual(480);
    }
  });
});

describe("mosaic", () => {
  it("places everyone inside the box without overlaps, for any cast size", () => {
    for (let n = 1; n <= 9; n++) {
      const { tiles, height } = mosaic(n, 600, 130, 8);
      expect(tiles).toHaveLength(n);
      for (const a of tiles) {
        expect(a.w).toBeGreaterThan(0);
        expect(a.x + a.w).toBeLessThanOrEqual(600.001);
        expect(a.y + a.h).toBeLessThanOrEqual(height);
        for (const b of tiles) {
          if (a === b) continue;
          const apart =
            a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y;
          expect(apart).toBe(true);
        }
      }
    }
  });

  it("has nothing to draw before it is measured", () => {
    expect(mosaic(4, 0, 130, 8)).toEqual({ tiles: [], height: 0 });
  });
});
