# 02: Design price in the custom order estimate and request

**What to build:** When a customer picks a gallery design, the estimate adds that design's price for the chosen size and shows it as its own line. With several gallery images the highest price counts. Lines without a size use the general decoration price. On submit, the server finds the design from the selected image, works out the design price itself, and stores it as the request's design quote. The baker's request editor and the AI quote helper start from that number.

**Blocked by:** 01: Gallery design price for each size

**Status:** ready-for-agent

- [ ] One pure function resolves an image's design price for a size: size price, else general price, else zero
- [ ] The custom order total takes the design price and returns it as its own part; the total is base + flavor + design + addons
- [ ] The wizard estimate updates when size, flavor, selected images, or addons change, including after going back to change the size
- [ ] The design step and the cart summary show the design price line when it is above zero
- [ ] Uploaded photos add no design price; sets are unchanged
- [ ] The server ignores any client design price, finds gallery images by the line's selected image URLs in the line's category, and stores the design part, the estimate, and the design quote
- [ ] The request editor's automatic design quote no longer counts the design twice; a design quote typed by hand still wins
- [ ] The AI quote helper receives the design price for each line's size
- [ ] Older requests without a design part still load, convert, and print as before
