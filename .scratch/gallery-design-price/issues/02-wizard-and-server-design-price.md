# 02: Design price in the custom order estimate and request

**What to build:** When a customer picks a gallery design, the estimate adds that design's price for the chosen size and shows it as its own line. With several gallery images the highest price counts. Lines without a size use the general decoration price. On submit, the server finds the design from the selected image, works out the design price itself, and stores it as the request's design quote. The baker's request editor and the AI quote helper start from that number.

**Blocked by:** 01: Gallery design price for each size

**Status:** done

- [x] One pure function resolves an image's design price for a size: size price, else general price, else zero
- [x] The custom order total takes the design price and returns it as its own part; the total is base + flavor + design + addons
- [x] The wizard estimate updates when size, flavor, selected images, or addons change, including after going back to change the size
- [x] The design step and the cart summary show the design price line when it is above zero
- [x] Uploaded photos add no design price; sets are unchanged
- [x] The server ignores any client design price, finds gallery images by the line's selected image URLs in the line's category, and stores the design part, the estimate, and the design quote
- [x] The request editor's automatic design quote no longer counts the design twice; a design quote typed by hand still wins
- [x] The AI quote helper receives the design price for each line's size
- [x] Older requests without a design part still load, convert, and print as before

## Implementation notes

- `src/lib/pricing/galleryDesignPrice.ts`: `resolveGalleryDesignPrice(image, diameterId)` (size row first, an explicit 0 stays 0, else `decorationPrice`, else 0) and `resolveLineDesignPrice(images, referenceImages, diameterId)` (highest among the selected gallery images; URLs not in the gallery, i.e. uploads, add nothing).
- `calculateCustomOrderTotal` takes `designPrice` and returns `designFee`. `priceBreakdown.designFee` is optional in the schema and the `CustomOrderPriceBreakdown` type, so older requests still parse.
- Wizard: `useLineDesignPrice` (in `src/components/custom-order/`) shares one cached `/api/gallery?categoryId=` request per category. Step 3 and Step 4 feed it into their existing price-sync effects. Only single (sized) categories pass a diameter; combo and quantity lines use the general price. The Design step, the cart summary and the success screen show a "Design" line when it is above zero.
- `POST /api/custom-orders`: `resolveLineDesignPricesFromGallery` (`src/lib/gallery/lineDesignPrices.ts`) runs one projected query over active `gallery_images` by the lines' URLs, keeps designs in each line's resolved category, and prices them. The client `designQuote` is always dropped; `designQuote` is stored only when the price is above 0, and `priceBreakdown` / `approximatePrice` are recomputed with it. Cake and flavor price handling is unchanged.
- Request editor: auto design quote = agreed − (estimate − `designFee`); a manual edit still wins for the session.
- AI `suggest-quote`: line `referenceImages` and `priceBreakdown` are no longer projected away (before this they were, so gallery anchors never matched). The context gains `lineDesignPrices[].designPriceForSize`, resolved with the same category and size rules as the server, plus `priceBreakdown.designFee`. Gallery categories are now sent as names, not ObjectIds.
- Index `gallery_images.imageUrl_1` added to `setupIndexes.ts`. It must be applied through the existing index setup.
- Known limits: the wizard shows no design line if the gallery request fails (the server still stores the right price). The stored `designQuote` is not capped at the agreed price at convert time; the editor recomputes it whenever the agreed price changes.
