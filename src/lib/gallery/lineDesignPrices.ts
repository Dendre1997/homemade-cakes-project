import type { Db } from "mongodb";
import { resolveLineDesignPrice, type DesignPricedImage } from "@/lib/pricing/galleryDesignPrice";

export interface DesignLine {
  referenceImages?: string[];
  /** Resolved catalog category of the line; null when unknown, which prices the line at 0. */
  categoryId: string | null;
  /** Only for sized (single) categories; combo and quantity lines use the general price. */
  diameterId?: string | null;
}

interface GalleryDesignDoc extends DesignPricedImage {
  categories?: unknown[];
}

function designsInCategory<T extends GalleryDesignDoc>(designs: T[], categoryId: string): T[] {
  return designs.filter((design) =>
    (Array.isArray(design.categories) ? design.categories : []).some((id) => String(id) === categoryId)
  );
}

export function priceLinesFromDesigns(designs: GalleryDesignDoc[], lines: DesignLine[]): number[] {
  return lines.map((line) =>
    line.categoryId
      ? resolveLineDesignPrice(designsInCategory(designs, line.categoryId), line.referenceImages, line.diameterId)
      : 0
  );
}

/**
 * The authoritative design price of each line, read from the gallery: only active designs whose
 * image URL the line selected and that belong to the line's category count.
 */
export async function resolveLineDesignPricesFromGallery(db: Db, lines: DesignLine[]): Promise<number[]> {
  const urls = [...new Set(lines.flatMap((line) => line.referenceImages ?? []).filter(Boolean))];
  if (urls.length === 0) return lines.map(() => 0);

  const designs = await db
    .collection<GalleryDesignDoc>("gallery_images")
    .find(
      { isActive: true, imageUrl: { $in: urls } },
      { projection: { _id: 0, imageUrl: 1, categories: 1, decorationPrice: 1, decorationPrices: 1 } }
    )
    .toArray();

  return priceLinesFromDesigns(designs, lines);
}
