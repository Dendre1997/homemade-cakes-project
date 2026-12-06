/**
 * Forward Math Pricing Engine for Custom Orders
 * ═══════════════════════════════════════════════
 *
 * This is the single source of truth for all custom-order pricing.
 * It is a PURE function — it has no side effects and makes no API calls.
 *
 * Architecture — strictly forward addition:
 *   baseCakePrice   = category.basePrice × size-multiplier (already computed by Step 3)
 *   flavorUpcharge  = flavor.price for the selected premium flavor (0 if standard)
 *   designFee       = gallery design price for this size (resolveLineDesignPrice), 0 without one
 *   addonsCost      = sum of selectedAddon.price × (quantity ?? 1) for this cake
 *   ─────────────────────────────────────────────────────
 *   grandTotal      = baseCakePrice + flavorUpcharge + designFee + addonsCost
 *
 * Usage:
 *   import { calculateCustomOrderTotal } from "@/lib/pricing/customOrderPricing";
 *
 *   const result = calculateCustomOrderTotal({
 *     cakeSizePrice: 120,   // from Step 3's approximatePrice useMemo
 *     flavorPrice: 10,      // from filteredFlavors.find(id)?.price
 *     designPrice: 25,      // from resolveLineDesignPrice(...)
 *     addons: selectedAddons,
 *   });
 *   // result.grandTotal → write to form as approximatePrice
 *   // result            → write to form as priceBreakdown
 */

import { addonsUnitCost } from "@/lib/addons/selectedAddonMath";

export interface PriceBreakdown {
  /** Size-adjusted cake price (category.basePrice × diameter multiplier, rounded). */
  baseCakePrice: number;
  /** Extra cost from a premium flavor selection — 0 for standard free flavors. */
  flavorUpcharge: number;
  /** Gallery design price for this size — 0 when no gallery design is selected. */
  designFee: number;
  /** Sum of addon unit price × addon quantity for this one cake. */
  addonsCost: number;
  /** The final grand total: baseCakePrice + flavorUpcharge + designFee + addonsCost. */
  grandTotal: number;
}

export function calculateCustomOrderTotal({
  cakeSizePrice,
  flavorPrice = 0,
  designPrice = 0,
  addons = [],
}: {
  /** The size-adjusted cake price computed by Step 3 (already rounded). */
  cakeSizePrice: number;
  /** The price field from the selected Flavor document. Defaults to 0. */
  flavorPrice?: number;
  /** The resolved gallery design price for this line. Defaults to 0. */
  designPrice?: number;
  /** The current addons array from form state. Defaults to empty array. */
  addons?: Array<{ price: number; quantity?: number }>;
}): PriceBreakdown {
  const baseCakePrice = cakeSizePrice;
  const flavorUpcharge = flavorPrice;
  const designFee = designPrice;
  const addonsCost = addonsUnitCost(addons);
  const grandTotal = baseCakePrice + flavorUpcharge + designFee + addonsCost;

  return { baseCakePrice, flavorUpcharge, designFee, addonsCost, grandTotal };
}
