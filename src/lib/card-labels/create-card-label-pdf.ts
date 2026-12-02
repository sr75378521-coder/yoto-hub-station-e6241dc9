import {
  CARD_HEIGHT_MM,
  CARD_WIDTH_MM,
  PAPER_SIZES,
  chunkIntoSheets,
  getSheetLayout,
  type PaperSize,
} from "./layout";

export interface CardLabelData {
  id: string;
  title: string;
  artwork?: string;
  tracks: string[];
}

interface PdfOptions {
  paper: PaperSize;
  includeBacks: boolean;
  cropGuides: boolean;
  onProgress?: (completed: number, total: number) => void;
}

async function artworkToJpeg(url: string, size = 512): Promise<string | null> {
  try {
    const response = await fetch(url);
    if (!response.ok) return null;
    const blob = await response.blob();
    const bitmap = await createImageBitmap(blob);
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const context = canvas.getContext("2d");
    if (!context) return null;
    const side = Math.min(bitmap.width, bitmap.height);
    context.drawImage(
      bitmap,
      (bitmap.width - side) / 2,
      (bitmap.height - side) / 2,
      side,
      side,
      0,
      0,
      size,
      size,
    );
    bitmap.close();
    return canvas.toDataURL("image/jpeg", 0.9);
  } catch {
    return null;
  }
}

function addCropGuides(doc: any, x: number, y: number) {
  const length = 2;
  doc.setDrawColor(150);
  doc.setLineWidth(0.15);
  for (const [cx, cy, sx, sy] of [
    [x, y, -1, -1],
    [x + CARD_WIDTH_MM, y, 1, -1],
    [x, y + CARD_HEIGHT_MM, -1, 1],
    [x + CARD_WIDTH_MM, y + CARD_HEIGHT_MM, 1, 1],
  ] as const) {
    doc.line(cx + sx * 1, cy, cx + sx * (1 + length), cy);
    doc.line(cx, cy + sy * 1, cx, cy + sy * (1 + length));
  }
}

function addFront(
  doc: any,
  card: CardLabelData,
  image: string | null,
  at: { x: number; y: number },
) {
  doc.setDrawColor(190);
  doc.setLineWidth(0.2);
  doc.roundedRect(at.x, at.y, CARD_WIDTH_MM, CARD_HEIGHT_MM, 2, 2);
  if (image) {
    doc.addImage(image, "JPEG", at.x + 3, at.y + 3, 48, 48);
  } else {
    doc.setFillColor(242, 242, 242);
    doc.roundedRect(at.x + 3, at.y + 3, 48, 48, 1.5, 1.5, "F");
    doc.setTextColor(130);
    doc.setFontSize(9);
    doc.text("MYO", at.x + 27, at.y + 29, { align: "center" });
  }
  doc.setTextColor(25);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  const lines = doc.splitTextToSize(card.title, 27) as string[];
  doc.text(lines.slice(0, 4), at.x + 55, at.y + 13, { lineHeightFactor: 1.25 });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(6.5);
  doc.setTextColor(110);
  doc.text("MAKE YOUR OWN", at.x + 55, at.y + 46);
}

function addBack(doc: any, card: CardLabelData, at: { x: number; y: number }) {
  doc.setDrawColor(190);
  doc.setLineWidth(0.2);
  doc.roundedRect(at.x, at.y, CARD_WIDTH_MM, CARD_HEIGHT_MM, 2, 2);
  doc.setTextColor(25);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  const title = doc.splitTextToSize(card.title, 72) as string[];
  doc.text(title.slice(0, 2), at.x + 6, at.y + 8, { lineHeightFactor: 1.2 });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7);
  doc.setTextColor(65);
  const tracks = card.tracks.length ? card.tracks : ["No track names available"];
  tracks.slice(0, 10).forEach((track, index) => {
    const line = doc.splitTextToSize(`${index + 1}. ${track}`, 70)[0] as string;
    doc.text(line, at.x + 7, at.y + 19 + index * 3.1);
  });
  if (tracks.length > 10) {
    doc.setTextColor(110);
    doc.text(`+ ${tracks.length - 10} more tracks`, at.x + 7, at.y + 50);
  }
}

/** Builds the PDF only after a user clicks Download, keeping jsPDF out of SSR. */
export async function createCardLabelPdf(cards: CardLabelData[], options: PdfOptions) {
  if (!cards.length) throw new Error("Choose at least one playlist");
  const { jsPDF } = await import("jspdf");
  const page = PAPER_SIZES[options.paper];
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: [page.width, page.height],
    compress: true,
  });

  const images = new Map<string, string | null>();
  for (let i = 0; i < cards.length; i++) {
    const card = cards[i]!;
    images.set(card.id, card.artwork ? await artworkToJpeg(card.artwork) : null);
    options.onProgress?.(i + 1, cards.length);
  }

  const sheets = chunkIntoSheets(cards);
  let firstPage = true;
  const beginPage = () => {
    if (firstPage) firstPage = false;
    else doc.addPage([page.width, page.height], "portrait");
  };

  sheets.forEach((sheet) => {
    const fronts = getSheetLayout(options.paper, sheet.length);
    beginPage();
    sheet.forEach((card, index) => {
      const at = fronts[index]!;
      addFront(doc, card, images.get(card.id) ?? null, at);
      if (options.cropGuides) addCropGuides(doc, at.x, at.y);
    });

    if (options.includeBacks) {
      const backs = getSheetLayout(options.paper, sheet.length, true);
      beginPage();
      sheet.forEach((card, index) => {
        const at = backs[index]!;
        addBack(doc, card, at);
        if (options.cropGuides) addCropGuides(doc, at.x, at.y);
      });
    }
  });

  doc.setProperties({
    title: "MYO card labels",
    subject: "Printable card fronts and tracklist backs",
    creator: "Yoto Control Center",
  });
  doc.save(`myo-card-labels-${options.paper}.pdf`);
}
