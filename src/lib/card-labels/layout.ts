export const CARD_WIDTH_MM = 85.6;
export const CARD_HEIGHT_MM = 54;
export const CARDS_PER_SHEET = 8;

export type PaperSize = "a4" | "letter";

export interface LabelPosition {
  x: number;
  y: number;
  width: number;
  height: number;
  row: number;
  column: number;
}

export const PAPER_SIZES: Record<PaperSize, { width: number; height: number; label: string }> = {
  a4: { width: 210, height: 297, label: "A4" },
  letter: { width: 215.9, height: 279.4, label: "US Letter" },
};

const COLUMNS = 2;
const ROWS = 4;
const GAP_X = 5;
const GAP_Y = 5;

/** Physical credit-card-sized labels, centred as a 2 × 4 grid on the paper. */
export function getSheetLayout(paper: PaperSize, count: number, mirrored = false): LabelPosition[] {
  if (!Number.isInteger(count) || count < 0 || count > CARDS_PER_SHEET) {
    throw new Error(`A sheet can contain between 0 and ${CARDS_PER_SHEET} cards`);
  }
  const page = PAPER_SIZES[paper];
  const gridWidth = COLUMNS * CARD_WIDTH_MM + (COLUMNS - 1) * GAP_X;
  const gridHeight = ROWS * CARD_HEIGHT_MM + (ROWS - 1) * GAP_Y;
  const startX = (page.width - gridWidth) / 2;
  const startY = (page.height - gridHeight) / 2;

  return Array.from({ length: count }, (_, index) => {
    const row = Math.floor(index / COLUMNS);
    const visualColumn = index % COLUMNS;
    const column = mirrored ? COLUMNS - 1 - visualColumn : visualColumn;
    return {
      x: startX + column * (CARD_WIDTH_MM + GAP_X),
      y: startY + row * (CARD_HEIGHT_MM + GAP_Y),
      width: CARD_WIDTH_MM,
      height: CARD_HEIGHT_MM,
      row,
      column: visualColumn,
    };
  });
}

export function chunkIntoSheets<T>(items: T[]): T[][] {
  const sheets: T[][] = [];
  for (let i = 0; i < items.length; i += CARDS_PER_SHEET) {
    sheets.push(items.slice(i, i + CARDS_PER_SHEET));
  }
  return sheets;
}

export function assertPrintableSelection(count: number): void {
  if (!Number.isInteger(count) || count < 1) throw new Error("Choose at least one playlist");
  if (count > CARDS_PER_SHEET) {
    throw new Error(`Choose up to ${CARDS_PER_SHEET} playlists per sheet`);
  }
}
