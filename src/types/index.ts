import { ObjectId } from "mongodb";
export interface Flavor {
  _id: string;
  name: string;
  price: number;
  description?: string;
  categoryIds?: string[];
  imageUrl?: string;
}

export interface SelectedAddon {
  addonId: string;
  name: string;
  variantId?: string;
  variantName: string;
  /** Unit price of the chosen variant. Line cost is this times quantity. */
  price: number;
  /**
   * How many of this addon belong to one cake or product.
   * Missing means one, so orders saved before quantity stay valid.
   */
  quantity?: number;
  imageUrl?: string;
}

export interface Addon {
  _id: string;
  name: string;
  description?: string;
  imageUrl?: string;
  categoryIds?: string[];
  isActive: boolean;
  /** When true, the client picks how many of this addon go on one cake. */
  allowQuantity?: boolean;
  /** Required only while allowQuantity is true. Whole number, at least 1. */
  maxQuantity?: number;
  variants: {
    _id?: string;
    name: string;
    price: number;
    imageUrl?: string;
  }[];
}

export interface Allergen {
  _id: string;
  name: string;
}

export interface IShape {
  _id: string;
  name: string;
  priceSurcharge: number;
  isDefault: boolean;
  isActive: boolean;
  imageUrl?: string;
}

export interface CakeTierSelection {
  tierIndex: number;
  sizeLabel: string;
  flavorId: string;
  flavorName?: string;
}

export interface Diameter {
  _id: string;
  name: string;
  sizeValue: number;
  servings: string;
  illustration: string;
  imageUrl?: string;
  categoryIds?: string[];
  basePrice?: number;
  shapeIds?: string[];
  /** Number of cake tiers (defaults to 1 for legacy diameters). Max 5. */
  tiersCount?: number;
  /** Human-readable size label per tier; length must equal tiersCount when tiersCount > 1. */
  tierSizes?: string[];
}

/** A catalog box with a fixed piece count (glossary: Set). Stored in `sets`. */
export interface CatalogSet {
  _id: string;
  name: string;
  /** How many pieces the set holds; whole number >= 1. */
  pieceCount: number;
  /** Set flavor limit: most flavors a customer may choose; whole number >= 1. */
  maxFlavors: number;
  imageUrl?: string;
  categoryIds?: string[];
  /** Custom-order estimate; when absent the estimate falls back to the category price per piece. */
  basePrice?: number;
  createdAt?: Date | string;
  updatedAt?: Date | string;
}

/** A catalog set assigned to a set product or combo, with that product's price for it. */
export interface AvailableSetConfig {
  setId: string;
  price: number;
}

export interface AvailableDiameterConfig {
  diameterId: string;
  price?: number;
  multiplier?: number;
}

// ... existing imports

export interface AppSettings {
  _id: string; // constant: "global_settings"
  
  store?: {
    isAcceptingOrders: boolean;
    vacationMessage?: string;
  };

  checkout: {
    isDeliveryEnabled: boolean;
    disabledMessage?: string;
    
    // New logistics fields
    deliveryFee?: number;
    minOrderForDelivery?: number;
    deliveryInstructions?: string;
    isPickupEnabled?: boolean;
    pickupAddress?: string;
    pickupInstructions?: string;
  };
  
  support?: {
    isLiveChatEnabled: boolean;
    botGreetingMessage?: string;
  };

  /** Email address displayed to customers for e-transfer payments */
  eTransferEmail?: string | null;

  /** Avatar for the virtual Candy bar group on /custom-order; empty falls back to the set collage. */
  candyBarImageUrl?: string;
}

export interface Product {
  _id: string;
  name: string;
  description: string;
  imageUrls: string[];
  categoryId: string;
  structureBasePrice: number;
  availableFlavorIds: string[];
  availableDiameterConfigs: AvailableDiameterConfig[];
  allergenIds: string[];
  isActive: boolean;
  inscriptionSettings?: {
    isAvailable: boolean;
    price: number;
    maxLength: number;
  };
  collectionIds?: string[];
  seasonalEventIds?: string[];
  
  // SEO
  slug: string;
  
  productType?: 'cake' | 'set' | 'combo' | 'custom'; // Defaults to 'cake'
  availableQuantityConfigs?: {
    _id?: string;
    label: string;
    quantity: number;
    price: number;
  }[];
  /** Catalog sets, in piece-count order; set flavor limits come from the sets themselves. */
  availableSetConfigs?: AvailableSetConfig[];
  comboConfig?: {
    hasCake: boolean;
    cakeFlavorIds: string[];
    cakeDiameterIds: string[];
    allowInscription: boolean;
  };
  defaultAddons?: { addonId: string; variantId: string }[];
}

export interface ProductFormData {
  name: string;
  description: string;
  categoryId: string;
  structureBasePrice: number;
  isActive: boolean;
  availableFlavorIds: string[];
  allergenIds: string[];
  availableDiameterConfigs: AvailableDiameterConfig[];
  imageUrls: string[];
  inscriptionSettings?: {
    isAvailable: boolean;
    price: number;
    maxLength: number;
  };
  collectionIds?: string[];
  seasonalEventIds?: string[];
  
  slug?: string;

  // NEW FIELDS for Form
  productType?: 'cake' | 'set' | 'combo' | 'custom';
  availableQuantityConfigs?: {
    label: string;
    quantity: number;
    price: number;
  }[];
  availableSetConfigs?: AvailableSetConfig[];
  comboConfig?: {
    hasCake: boolean;
    cakeFlavorIds: string[];
    cakeDiameterIds: string[];
    allowInscription: boolean;
  };
  defaultAddons?: { addonId: string; variantId: string }[];
}

export interface ProductCategory {
  _id: string;
  name: string;
  slug: string;
  manufacturingTimeInMinutes?: number;
  imageUrl: string;
  basePrice?: number;
  categoryType?: 'single' | 'set' | 'combo';
  /** Ordered flavor ids for public custom-order display. Unlisted flavors sort after these, by name. */
  flavorDisplayOrder?: string[];
}

export interface ProductWithCategory extends Product {
  category: ProductCategory;
  availableFlavors: Flavor[];
  availableDiameters: Diameter[];
  /** Assigned catalog sets (name, piece count, set flavor limit, icon); absent on older reads. */
  availableSets?: Pick<CatalogSet, "_id" | "name" | "pieceCount" | "maxFlavors" | "imageUrl">[];
}

export interface Collection {
  _id: string,
  name: string,
  description?: string,
  imageUrl?: string
  slug: string;
}

export interface SeasonalEvent {
  _id: string;
  name: string;
  description?: string;
  slug: string;
  heroBannerUrl?: string;
  themeColor?: string;
  startDate: Date | string;
  endDate: Date | string;
  isActive: boolean;
}

/** Catalog set chosen for a line item, with a snapshot of its name and piece count. */
export interface SetLineSelection {
  setId?: string;
  setName?: string;
  pieceCount?: number;
}

export interface CartItem {
  id: string;
  productId?: string;
  categoryId?: string;
  name: string;
  flavor?: string;
  diameterId?: string;
  shapeId?: string;
  price: number;
  quantity: number;
  imageUrl?: string;
  imageUrls?: string[];
  inscription?: string;
  originalPrice?: number;
  discountName?: string | null;
  discountId?: string | null;
  rowTotal?: number;
  isCustom?: boolean;
  isCombo?: boolean;
  
  // NEW FIELD
  selectedConfig?: SetLineSelection & {
    setCategoryId?: string;
    quantityConfigId?: string;
    cake?: {
      flavorId: string;
      diameterId: string;
      shapeId?: string;
      inscription?: string;
    };
    items?: { flavorId: string; count: number }[];
  };

  // Custom Order Fields
  productType?: 'cake' | 'set' | 'combo' | 'custom';
  customSize?: string;
  customShape?: string;
  customFlavor?: string;
  flavorNote?: string;
  isManualPrice?: boolean;
  designInstructions?: string;
  /** Admin-assigned decor/design fee (subset of agreedPrice / rowTotal). */
  designQuote?: number;
  addons?: SelectedAddon[];
  /** Per-tier flavor selections (multi-tier cakes). */
  tiers?: CakeTierSelection[];
}
export type UniqueCartItem = CartItem & {
  uniqueId: string;
  time: number;
};

export enum OrderStatus {
  NEW = "new",
  PAID = "paid",
  IN_PROGRESS = "in-progress",
  READY = "ready",
  DELIVERED = "delivered",
  CANCELLED = "cancelled",
  PENDING_CONFIRMATION = "pending_confirmation",
  /** Order is waiting for e-transfer or cash from the customer. */
  AWAITING_PAYMENT = "awaiting_payment",
  /** Payment is secured; order is confirmed and queued for baking. */
  CONFIRMED = "confirmed",
}

/**
 * Strict payment details attached to an order.
 * `method` reflects how the transaction was actually completed.
 * `expectedMethod` is set by the admin when converting a custom order,
 * indicating what payment form the customer agreed to use.
 */
export interface PaymentDetails {
  method: 'cash' | 'e-transfer' | 'square' | 'manual';
  /** Selected by admin during custom-order conversion; indicates expected customer payment form. */
  expectedMethod?: 'cash' | 'e-transfer';
  transactionId?: string;
  paidAt?: Date;
}

export interface Order {
  _id: string;
  customerId?: string;
  items: CartItem[];
  totalAmount: number;
  customerInfo: {
    name: string;
    email: string;
    phone: string;
    /** Digits-only phone for CRM matching. Written at insert/update, never derived in a query. */
    phoneDigits?: string;
    notes?: string;
    /** Customer social handle (without @); preserved from custom orders & explicit checkout if added later */
    socialNickname?: string;
    socialPlatform?: "instagram" | "facebook";
  };
  deliveryInfo: {
    method: "pickup" | "delivery";
    address?: string;
    deliveryDates: { date: Date; itemIds: string[]; timeSlot: string }[];
  };
  status: OrderStatus;
  /**
   * Single source of truth for the financial state of this order.
   * `true` means payment has been received and verified.
   */
  isPaid: boolean;
  /** Structured payment details; replaces the old chaotic `paymentDetails.status` string. */
  paymentDetails?: PaymentDetails;
  discountInfo?: {
    code?: string;
    name?: string;
    amount: number;
  };
  createdAt: Date;
  source?: 'web' | 'instagram' | 'facebook' | 'phone' | 'other' | 'admin-custom';
  referenceImages?: string[];
  notesLog?: {
    id: string;
    content: string;
    createdAt: Date | string;
    author?: string;
  }[];
  /** UID of the admin who has claimed/locked this order for processing. `null` means unclaimed. */
  claimedByUid?: string | null;
  /**
   * Secure random hex token guarding the public Payment Hub route
   * (`/pay/[orderId]?token=[token]`). Persistent (no expiry) so delayed
   * e-Transfers can still resolve the payment link.
   */
  paymentToken?: string;
}
/**
 * ── PUBLIC (scrubbed) order shapes ──────────────────────────────────────────
 * Customer-facing projection of an Order used on the public Payment Hub.
 * Contains NO sensitive/internal fields (no paymentToken, notesLog, source,
 * claimedByUid, transactionId, raw contact data). All ids are pre-resolved to
 * human-readable names and all pricing is derived server-side.
 */
export interface PublicOrderAddon {
  name: string;
  variantName?: string;
  /** Unit price of the chosen variant. */
  price: number;
  /** Addon quantity on one cake. Missing means one. */
  quantity?: number;
  /** How many cakes this addon is attached to. */
  itemQuantity: number;
}

export interface PublicOrderItem {
  name: string;
  quantity: number;
  rowTotal: number;
  displaySize?: string;
  displayShape?: string;
  displayFlavor?: string;
  /** Resolved multi-tier flavor breakdown for display. */
  displayTiers?: { sizeLabel: string; flavorName: string }[];
  flavorNote?: string;
  inscription?: string;
  designInstructions?: string;
  designQuote?: number;
  imageUrls: string[];
  isCombo?: boolean;
  comboCenter?: { flavorName: string; inscription?: string };
  comboBox?: { label?: string; items: { count: number; flavorName: string }[] };
  addons: PublicOrderAddon[];
}

export interface PublicOrderSummary {
  orderIdShort: string;
  /** ISO date string or null; formatted for display in the component. */
  createdAt: string | null;
  customer: {
    name?: string;
    /** e.g. j***@gmail.com */
    emailMasked?: string;
    /** e.g. ***-***-1234 */
    phoneMasked?: string;
    socialPlatform?: "instagram" | "facebook";
    socialNickname?: string;
  };
  fulfillment: {
    method: "pickup" | "delivery";
    deliveryDates: { date: string; timeSlot?: string }[];
    /** Formatted delivery address (delivery orders only). */
    addressText?: string;
  };
  items: PublicOrderItem[];
  pricing: {
    baseCakePrice: number;
    designFeesTotal?: number;
    addons: PublicOrderAddon[];
    discount?: { code?: string; name?: string; amount: number };
    total: number;
  };
  payment: {
    isPaid: boolean;
    expectedMethod?: "cash" | "e-transfer";
  };
  /** Pickup location from global settings (pickup orders only). */
  pickupAddress?: string;
  /** e-Transfer destination email from global settings. */
  eTransferEmail?: string;
}

export interface OrderItem {
  id: string;
  productId?: ObjectId;
  categoryId?: ObjectId;
  name: string;
  flavor?: string;
  diameterId?: ObjectId;
  shapeId?: ObjectId;
  price: number;
  quantity: number;
  imageUrl?: string;
  imageUrls?: string[];
  inscription?: string;
  originalPrice?: number;
  discountName?: string | null;
  discountId?: string | ObjectId | null;
  rowTotal?: number;
  isCustom?: boolean;
  
  // NEW FIELD (Synced with CartItem)
  selectedConfig?: SetLineSelection & {
    quantityConfigId?: string;
    cake?: {
      flavorId: string;
      diameterId: string;
      shapeId?: string;
      inscription?: string;
    };
    items?: { flavorId: string; count: number }[];
  };

  // Custom Order Fields
  productType?: 'cake' | 'set' | 'combo' | 'custom';
  customSize?: string;
  customShape?: string;
  customFlavor?: string;
  flavorNote?: string;
  isManualPrice?: boolean;
  designInstructions?: string;
  /** Admin-assigned decor/design fee (subset of agreedPrice / rowTotal). */
  designQuote?: number;
  addons?: SelectedAddon[];
  /** Per-tier flavor selections (multi-tier cakes). */
  tiers?: CakeTierSelection[];
}

export interface Address {
  street: string;
  city: string;
  postalCode: string;
  country: string;
  isDefault: boolean;
}

export interface User {
  _id: string;
  firebaseUid: string;
  email: string;
  role: "customer" | "admin";
  name?: {
    first?: string;
    last?: string;
  };
  phone?: string;
  addresses?: Address[];
  purchasedProductIds?: string[];
}

export interface ScheduleSettings {
  _id: string;
  leadTimeDays: number;
  defaultWorkMinutes: number;
  defaultAvailableHours: string[];
  weekdayHours?: {
    [day: number]: string[]; // 0=Sunday, 1=Monday, 2=Tuesday, 3=Wednesday, 4=Thursday, 5=Friday, 6=Saturday
  };

  dateOverrides: {
    date: Date;
    workMinutes?: number;
    isBlocked?: boolean;
    availableHours?: string[]
  }[];
}

export interface HeroSlide {
  _id: string;
  imageUrl: string;
  title: string;
  subtitle?: string;
  buttonText?: string;
  link?: string; 
}


export type DiscountType = "percentage" | "fixed";
export type DiscountTrigger = "automatic" | "code";
export type DiscountTargetType =
  | "all"
  | "category"
  | "collection"
  | "seasonal"
  | "product";

export interface Discount {
  _id: string | ObjectId;
  name: string;
  code: string; 

  type: DiscountType;
  value: number; // 10
  trigger: DiscountTrigger;

  
  targetType: DiscountTargetType;
  targetIds: (string | ObjectId)[];



  isActive: boolean;
  startDate: Date | string;
  endDate: Date | string;
  minOrderValue?: number;
  usageLimit?: number;
  usedCount: number;
}

export interface Blog {
  _id: string;
  title: string;
  slug: string;
  content: string; // HTML content
  imageUrl: string;
  isActive: boolean;
  publishedAt: Date | string;
  createdAt: Date;
  updatedAt: Date;
  relatedProductIds?: string[]; // Stored in DB
  relatedProducts?: Product[]; // Populated by API
}

export interface VideoBannerContent {
  _id: string; 
  videoUrl: string;
  buttonText: string;
  linkUrl: string;
  isActive: boolean;
}

/** Item-specific details for a single custom creation within a request. */
export interface CustomOrderItemDetails {
  size?: string;
  flavor?: string;
  flavorNote?: string;
  textOnCake?: string;
  designNotes?: string;
  shape?: string;
  diameterId?: string;
  /** Per-tier flavor selections (multi-tier cakes). */
  tiers?: CakeTierSelection[];
  /** Catalog set chosen for a set or combo line. */
  setId?: string;
  /** Image of that set at the time the customer confirmed it. */
  setImageUrl?: string;
  [key: string]: any;
}

/** Transparent itemized price breakdown for a single custom item. */
export interface CustomOrderPriceBreakdown {
  baseCakePrice: number;
  flavorUpcharge: number;
  /** Gallery design price for this size; absent on requests made before design pricing. */
  designFee?: number;
  addonsCost: number;
  grandTotal: number;
}

/**
 * A single custom creation within a Custom Order request.
 * A request (CustomOrder) may contain multiple of these (e.g. a tier cake + cupcakes).
 */
export interface CustomOrderItem {
  /** Client-generated stable id (used for React keys, useFieldArray, and convert itemIds). */
  id: string;
  /** Catalog category reference (canonical). Optional on legacy documents. */
  categoryId?: string;
  /** Denormalized category display name (snapshot at selection time). */
  category: 'Cake' | 'Bento' | 'Cupcakes' | 'Macarons' | string;
  details: CustomOrderItemDetails;
  referenceImages: string[];
  addons?: SelectedAddon[];
  priceBreakdown?: CustomOrderPriceBreakdown;
  /** Client-estimated price for this item. */
  approximatePrice?: number;
  /** Admin-agreed price for this item (set during review/quote). */
  agreedPrice?: number;
  /** Optional decor/design fee — subset of agreedPrice. Base = agreedPrice - designQuote. */
  designQuote?: number;
}

export interface CustomOrder {
  _id: string;
  status: 'pending_review' | 'converted' | 'rejected' | string;

  // --- ORDER-LEVEL (global) fields ---
  date: Date;
  timeSlot: string;
  deliveryMethod?: "pickup" | "delivery" | string;
  contact: {
    name: string;
    phone: string;
    email: string;
    /** Digits-only phone for CRM matching. Written at insert/update, never derived in a query. */
    phoneDigits?: string;
    socialNickname?: string;
    socialPlatform?: "instagram" | "facebook";
  };
  /** Customer-submitted allergy info (order-level: applies to the whole request). */
  allergies?: string;
  paymentPreference?: "cash" | "e-transfer";

  // --- ITEM-LEVEL (array) fields ---
  items: CustomOrderItem[];

  // --- Aggregated pricing (sum across items) ---
  /** Sum of items[].approximatePrice (client estimate). */
  approximatePriceTotal?: number;
  /** Sum of items[].agreedPrice (admin quote). */
  agreedPriceTotal?: number;

  // --- System / lifecycle fields ---
  convertedOrderId?: string;
  createdAt?: string | Date;
  updatedAt?: string | Date;
  userId?: string;
  adminNotes?: string;
  idempotencyKey?: string;
  rejectionReason?: string | null;

  // --- LEGACY flat fields (kept optional for backward compatibility) ---
  // Older documents stored a single item's data at the root level. These are
  // normalized into `items[0]` by normalizeCustomOrder(); prefer `items`.
  /** @deprecated legacy single-item field — use items[i].category */
  category?: 'Cake' | 'Bento' | 'Cupcakes' | 'Macarons' | string;
  /** @deprecated legacy single-item field — use items[i].details */
  details?: CustomOrderItemDetails;
  /** @deprecated legacy single-item field — use items[i].referenceImages */
  referenceImages?: string[];
  /** @deprecated legacy single-item field — use items[i].addons */
  addons?: SelectedAddon[];
  /** @deprecated legacy single-item field — use items[i].priceBreakdown */
  priceBreakdown?: CustomOrderPriceBreakdown;
  /** @deprecated legacy single-item field — use items[i].agreedPrice / agreedPriceTotal */
  agreedPrice?: number;
  /** @deprecated legacy single-item field — use items[i].approximatePrice / approximatePriceTotal */
  approximatePrice?: number;

  [key: string]: any;
}

// --- STATUSES AND ROLES ---

// Who sent the message
export type MessageSender = 'client' | 'admin' | 'bot';

// Chat lifecycle status
export type ChatStatus = 
  | 'bot_active'    // Client is talking to the bot (hidden in admin panel)
  | 'waiting_admin' // Client requested a human (shows as "new" in admin panel)
  | 'admin_active'  // Admin replied and is conducting the dialogue
  | 'archived_bot'  // Client closed the chat while still talking to the bot
  | 'resolved';     // Admin resolved the issue and closed the chat

// --- DATA STRUCTURE ---

// Individual message within the array
export interface IMessage {
  id: string; // Unique message ID (e.g., crypto.randomUUID())
  sender: MessageSender;
  text: string;
  createdAt: Date;
}

// Main chat object (MongoDB Document)
export interface IChat {
  _id?: string | ObjectId;
  userId: string; // Client ID from NextAuth session
  status: ChatStatus;
  hasUnread: boolean; // For highlighting with a red dot in the admin panel
  messages: IMessage[];
  createdAt: Date;
  updatedAt: Date;
}

export interface GalleryDecorationPrice {
  /** Stored as ObjectId; arrives as a string over JSON. */
  diameterId: string | ObjectId;
  price: number;
}

export interface IGalleryImage {
  _id: string | ObjectId;
  imageUrl: string;
  title: string;
  description?: string;
  categories: string[];      // e.g., ['cake', 'wedding', 'vintage']
  collectionIds?: string[];  // For filtering by collection
  decorationPrice?: number;  // Optional add-on price for this design
  /** Design price for specific cake sizes; a size not listed uses `decorationPrice`. */
  decorationPrices?: GalleryDecorationPrice[];
  isActive: boolean;         // Allows hiding without deleting
  createdAt: Date | string;
  updatedAt: Date | string;
  defaultAddons?: { addonId: string; variantId: string }[];
}

/** Virtual or catalog collection card for the gallery landing page. */
export interface GalleryCollectionCard {
  _id: string;
  name: string;
  slug: string;
  description?: string;
  latestImageUrl: string;
  latestImageId: string;
  imageCount: number;
}
