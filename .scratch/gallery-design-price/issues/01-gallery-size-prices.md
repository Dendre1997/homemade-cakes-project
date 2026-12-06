# 01: Gallery design price for each size

**What to build:** The owner opens a gallery image and enters a design price for each cake size used by that image's categories. Empty sizes keep using the image's general decoration price. Saving stores the size prices with the image. Only a signed-in admin can create or change gallery images.

**Blocked by:** None (can start immediately).

**Status:** done

- [x] A gallery image can store a list of size prices next to its general decoration price
- [x] Create and update accept size prices, reject a price that is not a number or is below zero, and drop duplicate or empty sizes
- [x] Create and update use the shared admin check as their first step
- [x] The gallery editor lists sizes linked to the image's categories with a price field for each, using the shared field height and radius
- [x] Changing the image's categories updates the size list without losing prices already typed for sizes that stay
- [x] Unsaved size prices count as unsaved changes, like the other gallery fields
- [x] Existing images without size prices open and save as before

**Notes:**
- Size prices are stored as `decorationPrices: [{ diameterId, price }]` with `diameterId` as an ObjectId, like `defaultAddons`. The type allows a string or an ObjectId because JSON delivers a string.
- `parseDecorationPrices` accepts a number or a numeric string only. A row with no size or an empty price is dropped, and a later row for the same size wins. The server also drops sizes that no longer exist.
- All four gallery admin methods (GET, POST, PATCH, DELETE) now start with `verifyAdminAPI()`; the local `isAdmin()` helper is gone. Calls without a session return 401.
- Prices for sizes hidden by the current categories are kept on save, so unticking a category or unlinking a size elsewhere never deletes a price. Ticket 02 resolves the price from the line's own size, so a hidden price is harmless.
- Unsaved-change detection treats no list and an empty list as the same and ignores row order.
- If sizes fail to load, the editor says so instead of showing "No sizes are linked".
- `npx tsc --noEmit` passed with 0 errors. The admin gallery page was not clicked in the browser: admin sign-in is Google and was not available in this session.
