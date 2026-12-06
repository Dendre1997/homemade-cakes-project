# Gallery design price by size

## Problem Statement

A gallery design costs more to decorate on a bigger cake, but each gallery image has only one decoration price, and the custom order estimate ignores it. A customer who picks a design from the gallery sees a cake price with no design cost. The baker then types the design part of the price by hand on every request. The AI quote helper sees one flat number that does not match the chosen size.

## Solution

The owner enters a design price for each cake size on a gallery image. The existing single decoration price stays as the default for any size without its own price and for products with no size. In the custom order wizard, a chosen gallery design adds its price for the chosen size to the estimate and shows it as its own line. On submit, the server finds the chosen design from the selected image, works out the design price itself, and stores it as the request's design quote. The baker and the AI quote helper start from that number.

## User Stories

1. As the owner, I want to enter a design price for each cake size on a gallery image, so that a bigger cake with the same design costs more.
2. As the owner, I want the size list on a gallery image to show only sizes used by that image's categories, so that I do not price sizes the design is never sold in.
3. As the owner, I want to leave a size empty, so that it uses the image's general decoration price.
4. As the owner, I want the general decoration price to stay, so that combos and quantity products still get a design price.
5. As the owner, I want a cleared or zero price to mean the design adds nothing at that size, so that I can make a design free on one size.
6. As the owner, I want prices that are not valid numbers or below zero rejected, so that a typo does not reach a customer.
7. As a customer, I want the design price for my size added to my estimate, so that the estimate matches what the baker will charge.
8. As a customer, I want to see the design price as its own line, so that I know why the estimate changed when I picked a design.
9. As a customer, I want the design price to follow my size when I go back and change it, so that the estimate is never stale.
10. As a customer who picks several gallery images, I want to be charged for one design only, the highest one, so that extra inspiration photos do not add cost.
11. As a customer who uploads my own photo, I want no automatic design price, so that the baker quotes my idea by hand.
12. As a customer ordering a tiered cake, I want the price for the tiered size I picked, so that tiered designs are priced as one cake.
13. As a customer ordering a combo or a quantity product, I want the general decoration price of my chosen design, so that those lines are still estimated.
14. As a customer ordering a set, I want nothing to change, so that sets keep skipping the design step.
15. As the baker, I want a new request to arrive with its design quote filled in, so that I do not type the design part myself.
16. As the baker, I want the automatic design quote to stay correct when I type the agreed price, so that the design part is not counted twice.
17. As the baker, I want the receipt, payment page, and email to keep showing the design line, so that the customer sees the same split after conversion.
18. As the baker, I want the AI quote helper to use the design price for the request's size, so that its suggestion starts from the right number.
19. As the owner, I want only signed-in admins to change gallery prices, so that a public request cannot edit them.
20. As the owner, I want existing gallery images and old requests to keep working, so that nothing breaks before I fill in sizes.

## Implementation Decisions

- A gallery image gets an optional list of size prices, each a diameter and a price. The general decoration price stays and remains optional.
- Design price for one image and one line: the price for the line's diameter if present; otherwise the general decoration price; otherwise zero. A line with no diameter uses the general decoration price.
- When a line has several gallery images, the line's design price is the highest of them. Uploaded photos do not count.
- One pure function resolves the design price from an image and a diameter. The custom order total function takes the design price as an input and returns it as its own part of the breakdown. The total is base + flavor + design + addons. No arithmetic happens elsewhere.
- The breakdown gains an optional design part. Older requests without it are still valid and read as zero.
- The wizard recomputes the estimate whenever the size, the flavor, the selected images, or the addons change.
- The customer never sends a gallery id or a design price. The server finds gallery images by matching the line's selected image URLs against active images in the line's category, the same way the AI quote helper already does. It then works out the design price and the estimate, and stores the design price as the line's design quote when it is above zero.
- In the request editor, the automatic design quote becomes the agreed price minus the non-design part of the estimate. A design quote the baker typed by hand still wins.
- The AI quote helper receives the resolved design price for each line's size next to the general decoration price.
- Gallery create and update move to the shared admin check used by every other admin route.
- The size editor lists sizes linked to any of the image's categories, uses the shared field height and radius, and saves with the rest of the gallery form.

## Testing Decisions

- A good check is: an image with a price for one size and a general price; a customer on that size, on another size, on a combo, and with an uploaded photo; the estimate line and the stored design quote in each case.
- There is no project test runner. The check is `npx tsc --noEmit`. Admin pages need Google sign-in, so a browser pass of the gallery editor and the request editor may be blocked. The public wizard can be checked in the browser.
- Do not assert private state. The visible result is the estimate line, the stored request, and the editor fields.

## Out of Scope

- Server checks of the cake base price and flavor price sent by the wizard. Today those come from the client; that needs its own work.
- Design prices on catalog products.
- Changing the receipt, payment page, or email layout.
- Sets, which skip the design step.

## Further Notes

- Confirmed: Q1 highest design price across chosen images; Q2 lines without a size use the general decoration price; Q3 a missing size price falls back to the general price, then zero, and the editor lists only sizes from the image's categories; Q4 the server design price fills the design quote and is given to the AI quote helper.
- Two tickets. The gallery editor is useful alone; the wizard and server pricing build on it.
