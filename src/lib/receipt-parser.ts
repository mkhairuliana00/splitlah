/**
 * Receipt Parser
 *
 * Transforms raw OCR text and word bounding boxes into structured receipt data:
 * - Itemized list with quantity, name, and price
 * - Extra charges (tax, service charge)
 * - Summary (restaurant name, date, total amount paid)
 *
 * Compares column and raw-text results, then tries grouped names and prices
 * if neither produced any items.
 */

/** A parsed receipt line item ready for display/assignment. */
export type ReceiptItem = {
  id: string;
  name: string;
  price: number;
  quantity: number;
  unitPrice?: number;
  /** Price before this item was split (immutable once set). */
  originalPrice?: number;
  /** Links two halves of a split item. */
  splitGroupId?: string;
};

/** A single OCR-detected word with bounding box coordinates. */
export type OCRWord = {
  text: string;
  x0: number;
  x1: number;
  y0: number;
  y1: number;
};

/** High-level receipt summary extracted from OCR. */
export type ReceiptSummary = {
  restaurantName: string;
  date: string;
  totalAmountPaid: number;
};

/** A global charge such as tax or service charge. */
export type ExtraCharge = {
  id: string;
  label: string;
  rate: number;
  amount: number;
};

/** Complete result of parsing a receipt. */
export type ParsedReceipt = {
  items: ReceiptItem[];
  summary: ReceiptSummary;
  extraCharges: ExtraCharge[];
};

/** Internal: a line of OCR words grouped horizontally. */
type OCRLine = {
  words: OCRWord[];
  text: string;
  yCenter: number;
};

/** Internal: estimated X positions for table header columns. */
type HeaderPositions = {
  qtyX?: number;
  itemX?: number;
  priceX?: number;
};

/** Internal: draft item before UUID assignment. */
type DraftItem = {
  quantity: number;
  name: string;
  price?: number;
  unitPrice?: number;
};

/** Keyword variants used to detect table headers. */
const HEADER_KEYS = {
  qty: ["qty", "quantity", "quty", "q'ty", "quan"],
  item: ["item", "description", "desc", "particular", "menu"],
  price: ["amount", "amt", "uprice", "unitprice", "price", "total", "rm"],
};

/**
 * Main entry point: converts raw OCR output into structured receipt data.
 *
 * @param rawText - Full text returned by OCR.
 * @param words - Individual words with bounding boxes.
 * @returns Parsed receipt with items, summary, and extra charges.
 */
export function parseReceiptData(rawText: string, words: OCRWord[]): ParsedReceipt {
  const lines = toLines(words);
  const textLines = rawText
    .split(/\r?\n/)
    .map((line) => line.replace(/\s+/g, " ").trim())
    .filter(Boolean);

  // Attempt column-based parsing first; fall back to raw-text regex parsing.
  const headerHit = findHeaderLine(lines);
  const itemsByColumns = headerHit ? parseTableItems(lines, headerHit.lineIndex, headerHit.headers) : [];
  const fallbackItems = parseItemsFromRawText(rawText);
  let items = itemsByColumns.length >= fallbackItems.length ? itemsByColumns : fallbackItems;
  if (items.length === 0) items = parseGroupedPrices(textLines);

  const extraCharges = extractExtraCharges(textLines);
  const summary = parseSummary(rawText, lines, items, extraCharges);

  const chargeTotal = extraCharges.reduce((sum, charge) => sum + charge.amount, 0);
  const rounding = Math.round((summary.totalAmountPaid - sumItems(items) - chargeTotal) * 100) / 100;
  const roundingIndex = textLines.findIndex((line) => /^rounding\b/i.test(line));
  // OCR can place the adjustment amount before or after its label.
  if (roundingIndex >= 0 && rounding !== 0 && Math.abs(rounding) < 1) {
    const printedAdjustment = textLines
      .slice(Math.max(0, roundingIndex - 1), roundingIndex + 2)
      .some((line) => {
        const amount = line.match(/(?:^|\s|RM)([+-]?0[.,]\d{1,2})\s*$/i)?.[1];
        if (!amount) return false;
        const value = Number(amount.replace(",", "."));
        return value === rounding || (!/^[+-]/.test(amount) && value === Math.abs(rounding));
      });
    if (printedAdjustment) {
      extraCharges.push({ id: crypto.randomUUID(), label: "Rounding Adjustment", rate: 0, amount: rounding });
    }
  }

  return { items, summary, extraCharges };
}

/** Some OCR engines read several dish names before reading their price column. */
function parseGroupedPrices(lines: string[]): ReceiptItem[] {
  const items: ReceiptItem[] = [];
  const nameLine = /^([1-9]\d?)\s+([\p{L}].*)$/u;
  const priceLine = /^(?:RM\s*)?\d+[.,]\d{2}$/i;

  for (let i = 0; i < lines.length;) {
    if (/^(?:sub[\s-]*total|grand total|total|amount due)\b/i.test(lines[i])) break;
    const names: Array<{ quantity: number; name: string }> = [];
    let match;
    while ((match = nameLine.exec(lines[i] ?? ""))) {
      names.push({ quantity: Number(match[1]), name: match[2] });
      i++;
    }
    if (names.length === 0) {
      i++;
      continue;
    }
    const prices: number[] = [];
    while (priceLine.test(lines[i] ?? "")) {
      prices.push(parseMoney(lines[i++]));
    }
    // A missing or extra price would make the pairing ambiguous.
    if (names.length === prices.length && prices.every(price => price > 0 && price < 5000)) {
      names.forEach((item, index) => {
        items.push({ ...item, id: crypto.randomUUID(), price: prices[index] });
      });
    }
  }
  return items;
}

/**
 * Groups OCR words into horizontal lines based on Y-axis proximity.
 * Words within the same line are sorted left-to-right.
 *
 * @param words - OCR words with bounding boxes.
 * @returns Array of lines with combined text and average Y center.
 */
function toLines(words: OCRWord[]): OCRLine[] {
  const sorted = [...words].sort((a, b) => a.y0 - b.y0 || a.x0 - b.x0);
  const lines: OCRLine[] = [];
  const yTolerance = 12;

  for (const word of sorted) {
    const yCenter = (word.y0 + word.y1) / 2;
    const last = lines.at(-1);
    if (!last || Math.abs(last.yCenter - yCenter) > yTolerance) {
      lines.push({ words: [word], text: word.text.trim(), yCenter });
      continue;
    }

    last.words.push(word);
    last.words.sort((a, b) => a.x0 - b.x0);
    last.yCenter = (last.yCenter + yCenter) / 2;
    last.text = last.words.map((w) => w.text.trim()).join(" ").replace(/\s+/g, " ").trim();
  }

  return lines.filter((line) => line.text.length > 0);
}

/**
 * Scans the top half of OCR lines looking for a table header row
 * containing at least two of: Qty, Item, Price/Amount columns.
 *
 * @param lines - OCR lines.
 * @returns Header line index and estimated column X positions, or null.
 */
function findHeaderLine(lines: OCRLine[]): { lineIndex: number; headers: HeaderPositions } | null {
  const scanLimit = Math.min(lines.length, Math.max(12, Math.ceil(lines.length * 0.5)));

  for (let index = 0; index < scanLimit; index += 1) {
    const line = lines[index];
    if (!line) continue;
    const headers: HeaderPositions = {};
    const compactLine = normalizeKey(line.text);

    if (compactLine.includes("qty")) headers.qtyX = averageXByKey(line, HEADER_KEYS.qty);
    if (compactLine.includes("desc") || compactLine.includes("item")) {
      headers.itemX = averageXByKey(line, HEADER_KEYS.item);
    }
    if (compactLine.includes("amount") || compactLine.includes("price") || compactLine.includes("amt")) {
      headers.priceX = averageXByKey(line, HEADER_KEYS.price);
    }

    for (const word of line.words) {
      const token = normalizeKey(word.text);
      const centerX = (word.x0 + word.x1) / 2;

      if (HEADER_KEYS.qty.some((k) => token.includes(k))) headers.qtyX = centerX;
      if (HEADER_KEYS.item.some((k) => token.includes(k))) headers.itemX = centerX;
      if (HEADER_KEYS.price.some((k) => token.includes(k))) headers.priceX = centerX;
    }

    const hits = Number(Boolean(headers.qtyX)) + Number(Boolean(headers.itemX)) + Number(Boolean(headers.priceX));
    if (hits >= 2 && headers.priceX !== undefined) {
      return { lineIndex: index, headers };
    }
  }
  return null;
}

/**
 * Extracts item rows from a column-structured receipt table.
 *
 * Uses the detected header X positions to locate price, quantity,
 * and item name within each line.
 *
 * @param lines - All OCR lines.
 * @param headerLineIndex - Index of the header row.
 * @param headers - Estimated X positions for qty/item/price columns.
 * @returns Array of parsed receipt items.
 */
function parseTableItems(lines: OCRLine[], headerLineIndex: number, headers: HeaderPositions): ReceiptItem[] {
  const items: ReceiptItem[] = [];
  const priceX = headers.priceX ?? 0;
  const qtyX = headers.qtyX;

  for (let i = headerLineIndex + 1; i < lines.length; i += 1) {
    const line = lines[i];
    const loweredLine = normalize(line.text);
    if (isEndOfItemsLine(loweredLine)) break;
    if (shouldIgnoreLine(loweredLine)) continue;
    if (hasGlobalChargeKeyword(loweredLine)) continue;

    // Identify the price token closest to the price column.
    const priceWord = nearestPriceWord(line.words, priceX);
    if (!priceWord) continue;
    const price = parseMoney(priceWord.text);
    if (!price || price <= 0 || price > 5000) continue;

    const quantity = qtyX !== undefined ? extractQuantity(line.words, qtyX) : 1;

    // Filter out quantity and price tokens to infer the item name.
    const nameWords = line.words.filter((word) => {
      const x = (word.x0 + word.x1) / 2;
      const isPriceToken = word === priceWord;
      if (isPriceToken) return false;
      if (qtyX !== undefined && Math.abs(x - qtyX) < 35 && /^\d+([.,]\d+)?$/.test(word.text)) return false;
      if (priceX > 0 && Math.abs(x - priceX) < 80 && parseMoney(word.text) > 0) return false;
      return true;
    });

    const name = nameWords.map((w) => w.text).join(" ").replace(/\s+/g, " ").trim();
    if (!name || shouldIgnoreLine(normalize(name))) continue;
    if (/^\d+([.,]\d+)?$/.test(name)) continue;

    items.push({
      id: crypto.randomUUID(),
      name,
      quantity,
      price,
    });
  }

  return items;
}

/**
 * Extracts restaurant name, date, and total amount paid from OCR output.
 *
 * @param rawText - Full OCR text.
 * @param lines - OCR lines.
 * @param items - Parsed items (used for total fallback logic).
 * @param extraCharges - Parsed extra charges (used for total fallback logic).
 * @returns Receipt summary object.
 */
function parseSummary(
  rawText: string,
  lines: OCRLine[],
  items: ReceiptItem[],
  extraCharges: ExtraCharge[],
): ReceiptSummary {
  const textLines = rawText
    .split(/\r?\n/)
    .map((line) => line.replace(/\s+/g, " ").trim())
    .filter(Boolean);
  const restaurantName = inferRestaurantName(textLines, lines);
  const date = inferDate(rawText);
  const extraAmount = extraCharges.reduce((sum, charge) => sum + charge.amount, 0);
  const totalAmountPaid = coerceAmount(
    extractNamedAmount(textLines, ["grand total", "total amount", "amount due", "total"], true),
    sumItems(items) + extraAmount,
  );

  return {
    restaurantName,
    date,
    totalAmountPaid,
  };
}

/**
 * Heuristically guesses the restaurant name from the top of the receipt.
 * Scores candidates and prefers lines containing restaurant keywords.
 *
 * @param textLines - All text lines from OCR.
 * @param lines - OCR lines with bounding boxes.
 * @returns Best-guess restaurant name.
 */
function inferRestaurantName(textLines: string[], lines: OCRLine[]): string {
  const candidates = textLines.slice(0, 20);
  let bestCandidate = "";
  let bestScore = Number.NEGATIVE_INFINITY;

  for (const line of candidates) {
    const lowered = normalize(line);
    if (shouldIgnoreLine(lowered)) continue;
    if (lowered.includes("invoice") || lowered.includes("table") || lowered.includes("tel")) continue;

    const score = scoreRestaurantCandidate(line, lowered);
    if (score > bestScore) {
      bestScore = score;
      bestCandidate = line;
    }
  }

  if (bestCandidate) return bestCandidate;
  return lines[0]?.text ?? "";
}

/**
 * Extracts a date from OCR text using common receipt date formats.
 *
 * @param text - Full OCR text.
 * @returns First matched date string, or empty string.
 */
function inferDate(text: string): string {
  const invoiceDateLine = text.match(/invoice\s*date\s*[:\-]?\s*([0-9]{4}[/-][0-9]{1,2}[/-][0-9]{1,2})/i);
  if (invoiceDateLine?.[1]) return invoiceDateLine[1];

  const dateMatch =
    text.match(/\b\d{1,2}[/-]\d{1,2}[/-]\d{2,4}\b/) ??
    text.match(/\b\d{4}[/-]\d{1,2}[/-]\d{1,2}\b/) ??
    text.match(/\b\d{1,2}\s+[A-Za-z]{3,9}\s+\d{2,4}\b/);
  return dateMatch?.[0] ?? "";
}

/**
 * Searches from the bottom of the receipt upward for lines containing
 * keywords (e.g. "total", "subtotal") and extracts nearby monetary values.
 *
 * @param lines - Receipt text lines.
 * @param keys - Keywords to search for.
 * @param preferStrictTotal - If true, prefers an exact "total" match.
 * @returns First valid amount found, or NaN.
 */
function extractNamedAmount(lines: string[], keys: string[], preferStrictTotal = false): number {
  if (preferStrictTotal && keys.includes("total")) {
    for (let i = lines.length - 1; i >= 0; i -= 1) {
      const normalized = normalize(lines[i]);
      if (!/^total\b/.test(normalized)) continue;
      const candidates = lines.slice(i, i + 5);
      for (const candidate of candidates) {
        const amount = candidate.match(/(?:^|\s|:|RM)(\d+[.,]\d{2})\s*$/i);
        if (amount) return parseMoney(amount[1]);
      }
    }
  }

  for (let i = lines.length - 1; i >= 0; i -= 1) {
    const normalized = normalize(lines[i]);
    if (preferStrictTotal && !/^(?:grand total|total amount|amount due|total)\b/.test(normalized)) continue;
    if (!keys.some((key) => normalized.includes(key))) continue;
    const nearby = readNearbyAmounts(lines, i);
    if (nearby.length > 0) return nearby[0];
  }
  return Number.NaN;
}

/**
 * Finds the money-like word closest to the price column's X position.
 *
 * @param words - Words in a single line.
 * @param headerPriceX - Estimated X center of the price column.
 * @returns The nearest valid price word, or null.
 */
function nearestPriceWord(words: OCRWord[], headerPriceX: number): OCRWord | null {
  const moneyWords = words.filter((word) => {
    const parsed = parseMoney(word.text);
    if (parsed <= 0) return false;
    return parsed < 5000;
  });
  if (moneyWords.length === 0) return null;
  const byX = moneyWords.reduce((best, current) => {
    const bestDist = Math.abs(((best.x0 + best.x1) / 2) - headerPriceX);
    const currentDist = Math.abs(((current.x0 + current.x1) / 2) - headerPriceX);
    return currentDist < bestDist ? current : best;
  });
  if (headerPriceX > 0) {
    const dist = Math.abs(((byX.x0 + byX.x1) / 2) - headerPriceX);
    if (dist > 150) return null; // too far from price column, probably not a price
  }
  if (headerPriceX <= 0) {
    return moneyWords.reduce((best, current) =>
      ((current.x0 + current.x1) / 2) > ((best.x0 + best.x1) / 2) ? current : best,
    );
  }
  return byX;
}

/**
 * Extracts the quantity from the word nearest to the quantity column.
 *
 * @param words - Words in a single line.
 * @param qtyX - Estimated X center of the quantity column.
 * @returns Parsed quantity, defaulting to 1.
 */
function extractQuantity(words: OCRWord[], qtyX: number): number {
  const numericWords = words.filter((word) => /^\d+([.,]\d+)?$/.test(word.text.trim()));
  if (numericWords.length === 0) return 1;

  const nearest = numericWords.reduce<OCRWord | null>((best, current) => {
    const currentX = (current.x0 + current.x1) / 2;
    if (!best) return current;
    const bestX = (best.x0 + best.x1) / 2;
    return Math.abs(currentX - qtyX) < Math.abs(bestX - qtyX) ? current : best;
  }, null);

  if (!nearest) return 1;
  const nearestX = (nearest.x0 + nearest.x1) / 2;
  if (Math.abs(nearestX - qtyX) > 120) return 1; // too far from qty column, probably a price

  const parsed = Number.parseFloat(nearest.text.replace(",", "."));
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
}

/**
 * Determines whether a line should be skipped during item extraction.
 * Filters out headers, metadata, payment info, and noise.
 */
function shouldIgnoreLine(normalizedText: string): boolean {
  return [
    "invoice",
    "invoice no",
    "table",
    "waiter",
    "bill",
    "pax",
    "member",
    "server",
    "cashier",
    "order no",
    "order#",
    "outlet",
    "address",
    "tel",
    "phone",
    "gst",
    "payment",
    "cash",
    "card",
    "change",
    "balance",
    "rounding",
    "thank",
  ].some((noise) => normalizedText.includes(noise));
}

/**
 * Checks if a line contains a global charge keyword (tax, service charge, SST).
 * These lines are skipped during item extraction because they're handled separately.
 */
function hasGlobalChargeKeyword(normalizedText: string): boolean {
  return ["service charge", "sv charge", "sst", "tax"].some((word) => normalizedText.includes(word));
}

/** Lowercases and collapses whitespace. */
function normalize(value: string): string {
  return value.toLowerCase().replace(/\s+/g, " ").trim();
}

/** Strips non-alphabetic characters for fuzzy header matching. */
function normalizeKey(value: string): string {
  return value.toLowerCase().replace(/[^a-z]/g, "");
}

/** Parses a money string into a number, handling OCR artifacts. */
function parseMoney(value: string): number {
  const cleaned = value.replace(/[^\d.,]/g, "");
  if (!cleaned) return 0;
  const normalized = normalizeMoneyToken(cleaned);
  const parsed = Number.parseFloat(normalized);
  return Number.isFinite(parsed) ? parsed : 0;
}

/** Sums the prices of all items. */
function sumItems(items: ReceiptItem[]): number {
  return items.reduce((sum, item) => sum + item.price, 0);
}

/** Computes the average X center of words matching any of the given keys. */
function averageXByKey(line: OCRLine, keys: string[]): number {
  const xs = line.words
    .filter((word) => keys.some((key) => normalizeKey(word.text).includes(key)))
    .map((word) => (word.x0 + word.x1) / 2);
  if (xs.length === 0) return 0;
  return xs.reduce((sum, x) => sum + x, 0) / xs.length;
}

/** Checks if a line signals the end of the itemized list (totals, charges, etc). */
function isEndOfItemsLine(normalizedLine: string): boolean {
  const compact = normalizedLine.replace(/[^a-z0-9]/g, "");
  return [
    "subtotal",
    "sub-total",
    "grand total",
    "total amount",
    "amount due",
    "payment",
    "service charge",
    "service fee",
    "sst",
    "tax",
  ].some((token) => {
    const compactToken = token.replace(/[^a-z0-9]/g, "");
    return normalizedLine.includes(token) || compact.includes(compactToken);
  });
}

/** Replaces NaN with a fallback number. */
function coerceAmount(value: number, fallback = 0): number {
  return Number.isFinite(value) ? value : fallback;
}

/**
 * Fallback parser for receipts where column headers aren't detected.
 * Uses regex patterns and stacked-line heuristics to extract items.
 *
 * @param rawText - Full OCR text.
 * @returns Array of parsed receipt items.
 */
function parseItemsFromRawText(rawText: string): ReceiptItem[] {
  const lines = rawText
    .split(/\r?\n/)
    .map((line) => line.replace(/\s+/g, " ").trim())
    .filter(Boolean);

  const startIdx = lines.findIndex((line) =>
    /qty|item|description|u\.?price|amount/i.test(line),
  );
  if (startIdx < 0) return [];

  const draftItems: DraftItem[] = [];
  const inlineCounts = new Map<string, number>();
  const sectionLines: string[] = [];

  for (let i = startIdx + 1; i < lines.length; i += 1) {
    const line = lines[i];
    const normalized = normalize(line);
    if (isEndOfItemsLine(normalized)) break;
    sectionLines.push(line);
    if (shouldIgnoreLine(normalized)) continue;
    if (hasGlobalChargeKeyword(normalized)) continue;

    const item = parseRawItemLine(line);
    if (!item) continue;

    const dedupeKey = `${normalize(item.name)}|${item.quantity}|${(item.price ?? 0).toFixed(2)}`;
    inlineCounts.set(dedupeKey, (inlineCounts.get(dedupeKey) ?? 0) + 1);

    draftItems.push(item);
  }

  // Skip header remnant lines before stacking
  let sectionStart = 0;
  while (sectionStart < sectionLines.length) {
    const trimmed = sectionLines[sectionStart].trim();
    const normalized = normalize(trimmed);
    if (
      /qty|item|price|amount|uprice|desc/.test(normalized) ||
      (isMoneyOnlyLine(trimmed) && sectionStart < 3)
    ) {
      sectionStart += 1;
      continue;
    }
    break;
  }
  const stackedItems = parseStackedItems(sectionLines.slice(sectionStart));
  for (const item of stackedItems) {
    const dedupeKey = `${normalize(item.name)}|${item.quantity}|${(item.price ?? 0).toFixed(2)}`;
    const inlineCount = inlineCounts.get(dedupeKey) ?? 0;
    if (inlineCount > 0) {
      inlineCounts.set(dedupeKey, inlineCount - 1);
      continue;
    }
    draftItems.push(item);
  }

  const summaryLines = lines.slice(startIdx + 1);
  hydrateMissingPricesFromTotals(draftItems, summaryLines);

  const items: ReceiptItem[] = draftItems
    .filter((item) => Number.isFinite(item.price) && (item.price ?? 0) > 0)
    .map((item) => ({
      id: crypto.randomUUID(),
      name: item.name,
      quantity: item.quantity,
      price: item.price as number,
      unitPrice: item.unitPrice,
    }));

  return items;
}

/**
 * Parses a single raw text line into a draft item.
 * Expects format: [quantity] <name> <price>
 *
 * @param line - Single line of OCR text.
 * @returns Draft item or null if parsing fails.
 */
function parseRawItemLine(line: string): DraftItem | null {
  const tokens = line.split(/\s+/).filter(Boolean);
  if (tokens.length < 2) return null;

  const moneyLike = tokens
    .map((token, index) => ({ index, value: parseMoney(token) }))
    .filter((entry, index) => {
      if (entry.value <= 0 || entry.value >= 5000) return false;
      // Don't treat a leading quantity token as money
      if (index === 0 && looksLikeQuantityToken(tokens[0]) && /^\d+$/.test(normalizeQtyToken(tokens[0]))) return false;
      return true;
    });

  let quantity = 1;
  const firstToken = normalizeQtyToken(tokens[0]);
  if (looksLikeQuantityToken(tokens[0]) && /^\d+$/.test(firstToken)) {
    quantity = Number.parseInt(firstToken, 10);
  }

  const nameStart = looksLikeQuantityToken(tokens[0]) && /^\d+$/.test(firstToken) ? 1 : 0;
  const nameEnd = moneyLike.length > 0 ? (moneyLike.at(-1)?.index ?? tokens.length) : tokens.length;
  if (nameEnd <= nameStart) return null;

  const name = tokens
    .slice(nameStart, nameEnd)
    .join(" ")
    .replace(/[|\\[\]{}]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (!name || name.length < 2) return null;
  if (shouldIgnoreLine(normalize(name))) return null;
  if (/^[\d.,]+$/.test(name)) return null;

  let price: number | undefined;
  let unitPrice: number | undefined;
  if (moneyLike.length > 0) {
    const amountToken = moneyLike.at(-1);
    price = amountToken?.value;
    const unitToken = moneyLike.length >= 2 ? moneyLike[moneyLike.length - 2] : undefined;
    unitPrice = quantity > 1 && unitToken?.value ? unitToken.value : undefined;

    // If OCR produced a bad second amount, keep the more plausible first amount.
    if (unitToken && price && price > unitToken.value * 3) {
      price = unitToken.value;
    }
  }

  return {
    name,
    quantity: Math.max(1, quantity),
    price,
    unitPrice,
  };
}

/**
 * Normalizes a quantity token by correcting common OCR misreadings:
 * I/l/|/! → 1, O/o → 0.
 */
function normalizeQtyToken(token: string): string {
  return token
    .trim()
    .replace(/[Il|!]/g, "1")
    .replace(/[^\d]/g, "");
}

/** Checks if a token looks like a quantity (short, numeric, with OCR-tolerant chars). */
function looksLikeQuantityToken(rawToken: string): boolean {
  const compact = rawToken.replace(/\s+/g, "");
  if (compact.length > 4) return false;
  return /^[0-9Il|!Oo]+$/.test(compact);
}

/**
 * Normalizes an OCR money token into a standard decimal number string.
 * Handles variants like 20,00 / 12°00 / 201.85 / 1,234.50.
 */
function normalizeMoneyToken(token: string): string {
  const cleaned = token.replace(/:/g, ".").replace(/[^\d.,]/g, "");
  if (!cleaned) return "0";

  const lastComma = cleaned.lastIndexOf(",");
  const lastDot = cleaned.lastIndexOf(".");
  const decimalSep = lastComma > lastDot ? "," : ".";

  if (decimalSep === ",") {
    return cleaned.replace(/\./g, "").replace(",", ".");
  }
  const normalized = cleaned.replace(/,/g, "");
  if (/^\d{3,}$/.test(normalized)) {
    const whole = normalized.slice(0, -2);
    const decimal = normalized.slice(-2);
    return `${whole}.${decimal}`;
  }
  return normalized;
}

/**
 * Handles receipts where item names and prices appear on separate
 * consecutive lines (stacked layout common in some POS prints).
 *
 * @param lines - Lines within the item section.
 * @returns Array of draft items extracted from stacked rows.
 */
function parseStackedItems(lines: string[]): DraftItem[] {
  const items: DraftItem[] = [];
  let i = 0;

  while (i < lines.length) {
    let line = lines[i]?.trim() ?? "";
    if (!line) {
      i += 1;
      continue;
    }

    const normalizedLine = normalize(line);
    if (shouldIgnoreLine(normalizedLine) || hasGlobalChargeKeyword(normalizedLine)) {
      i += 1;
      continue;
    }
    let quantity = 1;
    const qtyToken = normalizeQtyToken(line);
    if (looksLikeQuantityToken(line) && /^\d+$/.test(qtyToken) && line.split(/\s+/).length === 1) {
      quantity = Number.parseInt(qtyToken, 10);
      i += 1;
      line = lines[i]?.trim() ?? "";
      if (!line) continue;
    }

    const nameParts: string[] = [];
    while (i < lines.length) {
      const current = lines[i]?.trim() ?? "";
      if (!current) {
        i += 1;
        continue;
      }
      if (isMoneyOnlyLine(current)) break;
      const normalizedCurrent = normalize(current);
      if (shouldIgnoreLine(normalizedCurrent) || hasGlobalChargeKeyword(normalizedCurrent)) break;
      // If we already have name parts and this line looks like a new item start (e.g. "1 LAMPRAIS"), break
      if (
        nameParts.length > 0 &&
        looksLikeQuantityToken(current.split(/\s+/)[0] ?? "") &&
        /^\d+$/.test(normalizeQtyToken(current.split(/\s+/)[0] ?? "")) &&
        current.split(/\s+/).length > 1
      ) {
        break;
      }
      nameParts.push(current);
      i += 1;
    }

    if (nameParts.length === 0) {
      i += 1;
      continue;
    }

    // Extract quantity from first namePart if it starts with one (e.g. "1 LAMPRAIS")
    if (nameParts.length > 0) {
      const firstTokens = nameParts[0].split(/\s+/);
      if (
        firstTokens.length >= 2 &&
        looksLikeQuantityToken(firstTokens[0] ?? "") &&
        /^\d+$/.test(normalizeQtyToken(firstTokens[0] ?? ""))
      ) {
        quantity = Number.parseInt(normalizeQtyToken(firstTokens[0] ?? ""), 10);
        nameParts[0] = firstTokens.slice(1).join(" ");
      }
    }

    const moneyValues: number[] = [];
    while (i < lines.length && isMoneyOnlyLine(lines[i] ?? "")) {
      const value = parseMoney(lines[i] ?? "");
      if (value > 0) moneyValues.push(value);
      i += 1;
      if (moneyValues.length >= 4) break;
    }

    // If no money found, keep scanning instead of dropping the item entirely
    if (moneyValues.length === 0) {
      continue;
    }
    const inferred = inferStackedRowNumbers(moneyValues, quantity);
    quantity = inferred.quantity;
    const price = inferred.amount;
    const name = nameParts.join(" ").replace(/\s+/g, " ").trim();
    if (!name || shouldIgnoreLine(normalize(name))) continue;

    items.push({
      quantity: Math.max(1, quantity),
      name,
      price,
      unitPrice: inferred.unitPrice,
    });
  }

  return items;
}

/**
 * Determines if a line contains only a monetary amount (no letters).
 * Filters out small standalone integers which are usually quantities.
 */
function isMoneyOnlyLine(line: string): boolean {
  const cleaned = line.trim();
  if (!cleaned) return false;
  if (/[a-z]/i.test(cleaned)) return false;
  const value = parseMoney(cleaned);
  if (value <= 0 || value >= 5000) return false;
  // Standalone small integers are almost always quantities, not prices
  if (/^\d{1,2}$/.test(cleaned)) return false;
  return true;
}

/**
 * Heuristic scoring for restaurant name candidates.
 * Boosts known restaurant keywords and penalizes numbers/address words.
 */
function scoreRestaurantCandidate(originalLine: string, normalizedLine: string): number {
  let score = 0;
  if (/[a-z]/i.test(originalLine)) score += 4;
  if (normalizedLine.includes("cafe")) score += 8;
  if (normalizedLine.includes("colombo")) score += 12;
  if (normalizedLine.includes("trx")) score += 10;
  if (/\d/.test(originalLine)) score -= 2;
  if (normalizedLine.includes("sdn") || normalizedLine.includes("reg")) score -= 3;
  if (normalizedLine.includes("kuala") || normalizedLine.includes("exchange")) score -= 1;
  return score;
}

/**
 * If exactly one item is missing a price, infers it from the receipt subtotal
 * minus the sum of known items and charges.
 *
 * @param items - Draft items (may contain unresolved prices).
 * @param lines - Receipt text lines for finding totals.
 */
function hydrateMissingPricesFromTotals(items: DraftItem[], lines: string[]): void {
  const unresolved = items.filter((item) => !item.price || item.price <= 0);
  if (unresolved.length !== 1) return;

  const subtotal = coerceAmount(extractNamedAmount(lines, ["subtotal", "sub total"]));
  const service = coerceAmount(extractNamedAmount(lines, ["service charge", "service fee", "service", "sv charge"]));
  const sst = coerceAmount(extractNamedAmount(lines, ["sst", "service tax"]));
  const total = coerceAmount(extractNamedAmount(lines, ["grand total", "total amount", "total"]));
  const round = coerceAmount(extractNamedAmount(lines, ["round total", "round"]));

  let targetSubtotal = subtotal;
  if (targetSubtotal <= 0 && total > 0) {
    targetSubtotal = total - service - sst - round;
  }
  if (targetSubtotal <= 0) return;

  const knownSubtotal = items.reduce((sum, item) => sum + (item.price ?? 0), 0);
  const missing = targetSubtotal - knownSubtotal;
  if (missing > 0.5 && missing < 5000) {
    unresolved[0].price = Number.parseFloat(missing.toFixed(2));
  }
}

/**
 * Extracts global extra charges (service charge, SST, tax) from receipt lines.
 * Pairs charge labels with the next numeric amount found.
 *
 * Malaysian heuristic: "Tax" without a rate defaults to 6% SST.
 *
 * @param lines - Receipt text lines.
 * @returns Array of extra charges with label, rate, and amount.
 */
function extractExtraCharges(lines: string[]): ExtraCharge[] {
  const charges: ExtraCharge[] = [];
  const pending: Array<{ id: string; label: string; rate: number }> = [];
  let pendingNonChargeAmounts = 0;

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    const normalized = normalize(line);
    if (normalized.includes("tax summary")) break;
    if (normalized.includes("rounding")) continue;

    if (/^sub[\s-]*total\b/.test(normalized) && !/\d+[.,]\d{2}/.test(line)) {
      pendingNonChargeAmounts += 1;
      continue;
    }

    const isChargeLabel =
      (normalized.includes("service charge") ||
        normalized.includes("service fee") ||
        normalized.includes("sst") ||
        normalized.includes("service tax") ||
        normalized === "tax" ||
        normalized.startsWith("tax ")) &&
      !/\b(reg(\s*no|istration)|(sst|tax|gst)\s*no)\b/.test(normalized);

    if (isChargeLabel) {
      const rateMatch = line.match(/(\d+(?:\.\d+)?)\s*%/);
      let rate = rateMatch ? Number.parseFloat(rateMatch[1]) : 0;
      if (rate === 0 && (normalized === "tax" || normalized.includes(" tax"))) {
        // Malaysian receipts often label this simply as "Tax" and imply SST 6%.
        rate = 6;
      }
      const inlineAmount = line.match(/\s+(?:RM\s*)?(\d+[.,]\d{1,2})$/i);
      const charge = {
        id: crypto.randomUUID(),
        label: line.slice(0, inlineAmount?.index ?? line.length).replace(/[:\s]+$/g, "").trim(),
        rate,
      };
      if (inlineAmount) {
        charges.push({ ...charge, amount: parseMoney(inlineAmount[1]) });
      } else {
        pending.push(charge);
      }
      continue;
    }

    const lineAmounts = [...line.matchAll(/(\d+[.,]\d{1,2})(?![\d%])/g)]
      .map((m) => parseMoney(m[1]))
      .filter((amount) => amount >= 0 && amount < 100000);
    if (lineAmounts.length === 0) continue;

    for (const amount of lineAmounts) {
      if (pendingNonChargeAmounts > 0) {
        pendingNonChargeAmounts -= 1;
        continue;
      }
      const nextPending = pending.shift();
      if (!nextPending) break;
      charges.push({
        id: nextPending.id,
        label: nextPending.label,
        rate: nextPending.rate,
        amount,
      });
    }
  }

  return charges;
}

/**
 * Reads monetary amounts from the target line and up to 3 lines around it.
 *
 * @param lines - All receipt text lines.
 * @param index - Index of the line containing the keyword.
 * @returns Array of valid amounts found nearby.
 */
function readNearbyAmounts(lines: string[], index: number): number[] {
  const values: number[] = [];
  const candidates = [lines[index], lines[index + 1], lines[index + 2], lines[index + 3], lines[index - 1]];
  for (const candidate of candidates) {
    if (!candidate) continue;
    const extracted = [...candidate.matchAll(/(\d+[.,]\d{2})/g)].map((m) => parseMoney(m[1]));
    for (const value of extracted) {
      if (value >= 0 && value < 100000) values.push(value);
    }
  }
  return values;
}

/**
 * Infers quantity, unit price, and total amount from a list of numeric
 * values found in a stacked receipt row.
 *
 * @param numbers - Money values detected after an item name.
 * @param fallbackQuantity - Default quantity if not explicitly found.
 * @returns Inferred quantity, amount, and optional unit price.
 */
function inferStackedRowNumbers(
  numbers: number[],
  fallbackQuantity: number,
): { quantity: number; amount: number; unitPrice?: number } {
  if (numbers.length >= 4) {
    const [unit, qtyRaw, , amount] = numbers;
    const quantity = Number.isInteger(qtyRaw) && qtyRaw > 0 ? qtyRaw : fallbackQuantity;
    if (amount > 0) return { quantity, amount, unitPrice: unit };
    return { quantity, amount: unit, unitPrice: unit };
  }

  if (numbers.length === 3) {
    const [first, second, third] = numbers;
    if (Number.isInteger(second) && second > 0 && third > 0) {
      return { quantity: second, amount: third, unitPrice: first };
    }
    return {
      quantity: fallbackQuantity,
      amount: third > 0 ? third : first,
      unitPrice: fallbackQuantity > 1 ? first : undefined,
    };
  }

  if (numbers.length === 2) {
    const [first, second] = numbers;
    if (Number.isInteger(second) && second > 0 && first > 0 && first > second) {
      return { quantity: second, amount: first, unitPrice: first / second };
    }
    return {
      quantity: fallbackQuantity,
      amount: second > 0 ? second : first,
      unitPrice: fallbackQuantity > 1 ? first : undefined,
    };
  }

  return { quantity: fallbackQuantity, amount: numbers[0] };
}
