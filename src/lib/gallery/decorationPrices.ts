import { ObjectId } from "mongodb";

export type ParsedDecorationPrice = { diameterId: string; price: number };

export type DecorationPricesParseResult =
  | { ok: true; value: ParsedDecorationPrice[] }
  | { ok: false; error: string };

/**
 * Validates a gallery image's per-size design prices from a request body.
 * Rows with no size or an empty price are dropped; a later row for the same size replaces an earlier one.
 * A price that is not a finite number, or is below zero, rejects the whole list.
 */
export function parseDecorationPrices(raw: unknown): DecorationPricesParseResult {
  if (raw === null || raw === undefined) return { ok: true, value: [] };
  if (!Array.isArray(raw)) {
    return { ok: false, error: "decorationPrices must be a list" };
  }

  const bySize = new Map<string, number>();
  for (const row of raw) {
    if (!row || typeof row !== "object") continue;
    const { diameterId, price } = row as { diameterId?: unknown; price?: unknown };

    const id = typeof diameterId === "string" ? diameterId.trim() : String(diameterId ?? "").trim();
    if (!id) continue;
    if (!ObjectId.isValid(id)) {
      return { ok: false, error: "decorationPrices has an invalid size" };
    }

    if (price === null || price === undefined) continue;
    if (typeof price === "string" && price.trim() === "") continue;
    const amount =
      typeof price === "number" ? price : typeof price === "string" ? Number(price.trim()) : NaN;
    if (!Number.isFinite(amount) || amount < 0) {
      return { ok: false, error: "Design prices must be numbers of 0 or more" };
    }

    bySize.set(id, amount);
  }

  return {
    ok: true,
    value: Array.from(bySize, ([diameterId, price]) => ({ diameterId, price })),
  };
}
