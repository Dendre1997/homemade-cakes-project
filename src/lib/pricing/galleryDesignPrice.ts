/**
 * Design price of gallery designs, shared by the custom order wizard and POST /api/custom-orders.
 * Pure: no I/O, safe on the client and the server.
 */

export interface DesignPricedImage {
  imageUrl?: string;
  decorationPrice?: number | null;
  decorationPrices?: { diameterId: unknown; price: unknown }[] | null;
}

function usablePrice(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : undefined;
}

/**
 * One design for one size: the size's own price (an explicit 0 means free), else the general
 * decoration price, else 0. A line without a size uses the general price.
 */
export function resolveGalleryDesignPrice(
  image: DesignPricedImage,
  diameterId?: string | null
): number {
  const general = usablePrice(image.decorationPrice) ?? 0;
  if (!diameterId) return general;
  const entry = image.decorationPrices?.find((p) => String(p.diameterId) === String(diameterId));
  return (entry ? usablePrice(entry.price) : undefined) ?? general;
}

/** The highest design price among the gallery designs the line selected; uploaded photos add nothing. */
export function resolveLineDesignPrice(
  galleryImages: DesignPricedImage[],
  referenceImages: readonly string[] | undefined,
  diameterId?: string | null
): number {
  const selected = new Set(referenceImages ?? []);
  if (selected.size === 0) return 0;
  return galleryImages
    .filter((image) => image.imageUrl && selected.has(image.imageUrl))
    .reduce((highest, image) => Math.max(highest, resolveGalleryDesignPrice(image, diameterId)), 0);
}
