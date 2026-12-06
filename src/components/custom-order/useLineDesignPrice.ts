import { useEffect, useState } from "react";
import type { IGalleryImage } from "@/types";
import { resolveLineDesignPrice } from "@/lib/pricing/galleryDesignPrice";

const galleryByCategory = new Map<string, Promise<IGalleryImage[]>>();

/** Active gallery designs of one category, fetched once per page load and shared by the wizard steps. */
export function fetchCategoryGallery(categoryId: string): Promise<IGalleryImage[]> {
  const cached = galleryByCategory.get(categoryId);
  if (cached) return cached;
  const request = fetch(`/api/gallery?categoryId=${encodeURIComponent(categoryId)}`)
    .then((res) => {
      if (!res.ok) throw new Error(`Gallery request failed (${res.status})`);
      return res.json();
    })
    .then((data: unknown) => (Array.isArray(data) ? (data as IGalleryImage[]) : []))
    .catch((error) => {
      galleryByCategory.delete(categoryId);
      throw error;
    });
  galleryByCategory.set(categoryId, request);
  return request;
}

/** Wizard-side estimate of a line's design price; the server resolves the stored value itself. */
export function useLineDesignPrice({
  categoryId,
  referenceImages,
  diameterId,
}: {
  categoryId?: string | null;
  referenceImages?: string[];
  diameterId?: string | null;
}): number {
  const [gallery, setGallery] = useState<{ categoryId: string; images: IGalleryImage[] } | null>(null);
  const hasImages = (referenceImages?.length ?? 0) > 0;

  useEffect(() => {
    if (!categoryId || !hasImages) return;
    let cancelled = false;
    fetchCategoryGallery(categoryId)
      .then((images) => {
        if (!cancelled) setGallery({ categoryId, images });
      })
      .catch((error) => console.error("Failed to load gallery design prices", error));
    return () => {
      cancelled = true;
    };
  }, [categoryId, hasImages]);

  if (!categoryId || !hasImages || gallery?.categoryId !== categoryId) return 0;
  return resolveLineDesignPrice(gallery.images, referenceImages, diameterId);
}
