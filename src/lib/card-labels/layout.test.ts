import { describe, expect, it } from "vitest";
import {
  CARD_HEIGHT_MM,
  CARD_WIDTH_MM,
  CARDS_PER_SHEET,
  PAPER_SIZES,
  assertPrintableSelection,
  chunkIntoSheets,
  getSheetLayout,
} from "./layout";

describe("MYO card label layout", () => {
  it("uses the exact physical card size", () => {
    expect(CARD_WIDTH_MM).toBe(54);
    expect(CARD_HEIGHT_MM).toBe(85.6);
    expect(CARDS_PER_SHEET).toBe(6);
  });

  it("fits six labels inside A4 and US Letter paper", () => {
    for (const paper of ["a4", "letter"] as const) {
      const page = PAPER_SIZES[paper];
      for (const label of getSheetLayout(paper, 6)) {
        expect(label.x - 3).toBeGreaterThanOrEqual(0);
        expect(label.y - 3).toBeGreaterThanOrEqual(0);
        expect(label.x + label.width + 3).toBeLessThanOrEqual(page.width);
        expect(label.y + label.height + 3).toBeLessThanOrEqual(page.height);
      }
      expect(getSheetLayout(paper, 6)).toHaveLength(6);
    }
  });

  it("mirrors the back-sheet columns for duplex printing", () => {
    const fronts = getSheetLayout("a4", 2);
    const backs = getSheetLayout("a4", 2, true);
    expect(backs[0]?.x).toBe(fronts[1]?.x);
    expect(backs[1]?.x).toBe(fronts[0]?.x);
    expect(backs[0]?.y).toBe(fronts[0]?.y);
  });

  it("splits larger collections into full sheets and a remainder", () => {
    const sheets = chunkIntoSheets(Array.from({ length: 18 }, (_, i) => i + 1));
    expect(sheets.map((sheet) => sheet.length)).toEqual([6, 6, 6]);
    expect(sheets[2]).toEqual([13, 14, 15, 16, 17, 18]);
  });

  it("enforces the six-playlist interactive selection limit", () => {
    expect(() => assertPrintableSelection(6)).not.toThrow();
    expect(() => assertPrintableSelection(0)).toThrow("at least one");
    expect(() => assertPrintableSelection(7)).toThrow("up to 6");
  });
});
