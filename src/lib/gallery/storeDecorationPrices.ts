import { ObjectId } from "mongodb";
import clientPromise from "@/lib/db";
import type { ParsedDecorationPrice } from "@/lib/gallery/decorationPrices";

/** Keeps only sizes that exist in `diameters`, stored with ObjectId ids like `defaultAddons`. */
export async function toStoredDecorationPrices(prices: ParsedDecorationPrice[]) {
  if (prices.length === 0) return [];
  const client = await clientPromise;
  const db = client.db(process.env.MONGODB_DB_NAME);
  const ids = prices.map((p) => new ObjectId(p.diameterId));
  const existing = await db
    .collection("diameters")
    .find({ _id: { $in: ids } }, { projection: { _id: 1 } })
    .toArray();
  const known = new Set(existing.map((d) => d._id.toString()));
  return prices
    .filter((p) => known.has(p.diameterId))
    .map((p) => ({ diameterId: new ObjectId(p.diameterId), price: p.price }));
}
