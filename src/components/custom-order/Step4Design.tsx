import { useFormContext, Controller } from "react-hook-form";
import { CustomOrderRequestData } from "@/lib/validation/customOrderSchema";
import { useState, useEffect, useMemo, useRef } from "react";
import { Check, AlertCircle } from "lucide-react";
import Spinner from "@/components/ui/Spinner";
import Image from "next/image";
import { Textarea } from "@/components/ui/Textarea";
import { Switch } from "@/components/ui/Switch";
import { Label } from "@/components/ui/Label";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import { MultiImageUpload } from "@/components/custom-order/MultiImageUpload";
import { AddonSelector } from "@/components/shared/AddonSelector";
import { Addon, IGalleryImage, SelectedAddon, Collection, ProductCategory } from "@/types";
import { calculateCustomOrderTotal } from "@/lib/pricing/customOrderPricing";
import { catalogAllowsQuantity } from "@/lib/addons/selectedAddonMath";
import { findCategoryForCustomOrderItem } from "@/lib/customOrderCategory";
import { fetchCategoryGallery, useLineDesignPrice } from "./useLineDesignPrice";

export default function Step4Design({ itemIndex }: { itemIndex: number }) {
  const { control, watch, setValue, getValues, formState: { errors } } = useFormContext<CustomOrderRequestData>();
  const ip = (sub: string): any => `items.${itemIndex}.${sub}`;
  const itemErrors = (errors.items?.[itemIndex] as any) ?? undefined;
  const textOnCakeWatcher = watch(ip("details.textOnCake"));
  const [showInscriptionInput, setShowInscriptionInput] = useState(!!textOnCakeWatcher);

  const designNotesWatcher = watch(ip("details.designNotes"));
  const [designNotesSelection, setDesignNotesSelection] = useState<"yes" | "no" | null>(
    designNotesWatcher ? (designNotesWatcher === "Same as on reference" ? "no" : "yes") : null
  );
  
  const [isLoadingCatalog, setIsLoadingCatalog] = useState(true);
  const [catalogImages, setCatalogImages] = useState<string[]>([]);
  const [galleryData, setGalleryData] = useState<IGalleryImage[]>([]);
  const [allAddons, setAllAddons] = useState<Addon[]>([]);
  const [allCollections, setAllCollections] = useState<Collection[]>([]);
  const [selectedCollectionId, setSelectedCollectionId] = useState<string | null>(null);
  
  // Category ID & Type State
  const [activeCategoryId, setActiveCategoryId] = useState<string | undefined>(undefined);
  const [activeCategoryType, setActiveCategoryType] = useState<string | undefined>(undefined);

  // Wizard Data
  const categoryId = watch(ip("categoryId"));
  const categoryName = watch(ip("category"));
  const referenceImages = (watch(ip("referenceImages")) as string[]) || []; // Up to 3
  const selectedAddons = (watch(ip("addons")) as any[]) || [];

  // Refs for Auto-Scroll
  const carouselRef = useRef<HTMLDivElement>(null);
  const hasAutoScrolled = useRef(false);

  const diameterId = watch(ip("details.diameterId")) as string | undefined;
  const isSizedCategory = !activeCategoryType || activeCategoryType === "single";
  const designPrice = useLineDesignPrice({
    categoryId: activeCategoryId,
    referenceImages,
    diameterId: isSizedCategory ? diameterId : null,
  });

  // ── Addon & Design Price Sync: Forward Math Engine ──────────────────────────────
  // Whenever addons or the selected designs' price change in Step 4, we re-run the
  // pricing engine. priceBreakdown.baseCakePrice and .flavorUpcharge come from
  // Step 3 and are read via getValues() (NON-reactive) to avoid a circular
  // dependency — we don't want this effect to re-fire when we write the new
  // breakdown back to the form.
  useEffect(() => {
    const pb = getValues(ip("priceBreakdown")) as
      | { baseCakePrice: number; flavorUpcharge: number }
      | undefined;
    if (!pb) return; // Step 3 hasn't run yet; nothing to update

    const result = calculateCustomOrderTotal({
      cakeSizePrice: pb.baseCakePrice,
      flavorPrice: pb.flavorUpcharge,
      designPrice,
      addons: selectedAddons,
    });

    setValue(ip("approximatePrice"), result.grandTotal > 0 ? result.grandTotal : undefined);
    setValue(ip("priceBreakdown"), result);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedAddons, designPrice]); // getValues/setValue are stable refs

  // Fetch Pipeline: Categories -> Gallery Images
  useEffect(() => {
    async function fetchCatalogInspiration() {
      setIsLoadingCatalog(true);
      try {
        const [catRes, addonsRes, colsRes] = await Promise.all([
            fetch("/api/categories"),
            fetch("/api/addons"),
            fetch("/api/collections/all")
        ]);
        if (!catRes.ok) throw new Error("Failed to load categories");
        const categories: Pick<ProductCategory, "_id" | "name" | "categoryType">[] =
          await catRes.json();
        if (addonsRes.ok) {
            setAllAddons(await addonsRes.json());
        }
        if (colsRes.ok) {
            setAllCollections(await colsRes.json());
        }

        const activeCategoryObj = findCategoryForCustomOrderItem(
          { categoryId, category: categoryName },
          categories
        );
        const resolvedCategoryId = activeCategoryObj?._id;

        if (resolvedCategoryId) {
          setActiveCategoryId(String(resolvedCategoryId));
          setActiveCategoryType(activeCategoryObj?.categoryType);
          const galleryImages = await fetchCategoryGallery(String(resolvedCategoryId));
          setGalleryData(galleryImages);
          const images = galleryImages
            .map((img: any) => img.imageUrl)
            .filter(Boolean) as string[];
          const uniqueImages = Array.from(new Set(images)) as string[];
          setCatalogImages(uniqueImages);
        } else {
          setActiveCategoryId(undefined);
          setActiveCategoryType(undefined);
        }
      } catch (err) {
        console.error("Failed to fetch inspiration catalog", err);
      } finally {
        setIsLoadingCatalog(false);
      }
    }

    if (categoryId || categoryName) fetchCatalogInspiration();
  }, [categoryId, categoryName]);

  // -- Auto-Scroll Performance --
  useEffect(() => {
    // Only scroll once catalog images are loaded and we haven't scrolled yet in this mount
    if (!isLoadingCatalog && catalogImages.length > 0 && referenceImages.length > 0 && !hasAutoScrolled.current) {
      // Small timeout to ensure DOM has rendered the buttons
      const timeoutId = setTimeout(() => {
        const firstReference = referenceImages[0];
        if (catalogImages.includes(firstReference)) {
          const targetElement = carouselRef.current?.querySelector(`[data-image-url="${CSS.escape(firstReference)}"]`);
          if (targetElement) {
            targetElement.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
            hasAutoScrolled.current = true;
          }
        }
      }, 100);

      return () => clearTimeout(timeoutId);
    }
  }, [isLoadingCatalog, catalogImages, referenceImages]);

  // Derived Limitations
  const maxImages = 3;
  const currentTotal = referenceImages.length;
  const isAtCapacity = currentTotal >= maxImages;
  const remainingSlots = maxImages - currentTotal;

  const handleToggleCarouselImage = (url: string) => {
    const isAlreadySelected = referenceImages.includes(url);
    const galleryImage = galleryData.find(g => g.imageUrl === url);
    const addonsToToggle = galleryImage?.defaultAddons || [];
    
    if (isAlreadySelected) {
       setValue(ip("referenceImages"), referenceImages.filter((u: string) => u !== url), { shouldValidate: true });
       // Deselection Hydration: Remove these default addons if no other selected image requires them
       if (addonsToToggle.length > 0) {
           const otherSelectedUrls = referenceImages.filter((u: string) => u !== url);
           const otherRequiredVariants = new Set<string>();
           otherSelectedUrls.forEach((u: string) => {
               const g = galleryData.find(x => x.imageUrl === u);
               g?.defaultAddons?.forEach((da: any) => otherRequiredVariants.add(da.variantId.toString()));
           });
           
           const newAddons = selectedAddons.filter((sa: SelectedAddon) => {
               // If this selected addon was part of the removed image's defaults
               const wasInjected = addonsToToggle.some((da: any) => da.variantId.toString() === sa.variantId?.toString());
               // Keep it if another image requires it
               if (wasInjected && sa.variantId) {
                   return otherRequiredVariants.has(sa.variantId.toString());
               }
               return true;
           });
           setValue(ip("addons"), newAddons, { shouldValidate: true });
       }
    } else {
       if (isAtCapacity) {
          alert("Maximum of 3 images reached. Deselect an image to add a different one.");
          return;
       }
       setValue(ip("referenceImages"), [...referenceImages, url], { shouldValidate: true });
       // Selection Hydration: Inject default addons
       if (addonsToToggle.length > 0 && allAddons.length > 0) {
           const newAddons = [...selectedAddons];
           for (const da of addonsToToggle as any[]) {
               const alreadySelected = newAddons.some((sa: SelectedAddon) => sa.variantId?.toString() === da.variantId.toString());
               if (!alreadySelected) {
                   const addonObj = allAddons.find(a => a._id.toString() === da.addonId.toString());
                   const variantObj = addonObj?.variants.find(v => v._id?.toString() === da.variantId.toString());
                   if (addonObj && variantObj) {
                       newAddons.push({
                           addonId: addonObj._id.toString(),
                           variantId: variantObj._id?.toString(),
                           name: addonObj.name,
                           variantName: variantObj.name,
                           price: variantObj.price,
                           imageUrl: variantObj.imageUrl || addonObj.imageUrl,
                           ...(catalogAllowsQuantity(addonObj) ? { quantity: 1 } : {}),
                       });
                   }
               }
           }
           setValue(ip("addons"), newAddons, { shouldValidate: true });
       }
    }
  };



  // Derived state for filtering
  const filteredCatalogImages = useMemo(() => {
    if (!selectedCollectionId) return catalogImages;
    return catalogImages.filter(url => {
      const img = galleryData.find(g => g.imageUrl === url);
      return img?.collectionIds?.includes(selectedCollectionId);
    });
  }, [catalogImages, galleryData, selectedCollectionId]);

  const hasCollections = galleryData.some(img => img.collectionIds && img.collectionIds.length > 0);

  // Split images for visual grouping (Uploaded vs Catalog)
  const uploadedSelectedImages = referenceImages.filter(url => !catalogImages.includes(url));
  const catalogSelectedImagesCount = referenceImages.filter(url => catalogImages.includes(url)).length;

  return (
    <div className="space-y-10 animate-in fade-in duration-500">
      <div className="text-center">
        <p className="text-primary/70 mt-2">
          Pick from our catalog or upload your own references.
        </p>
      </div>

      <div className="space-y-10">
        {/* ROW 1: INSPIRATION CAROUSEL */}
        <div className="border-b border-primary/10 pb-10">
          <p className="text-sm text-primary/60 mb-4">
            Tap any design to use it as inspiration for your order
          </p>

          {/* COLLECTION NAV UI */}
          {!isLoadingCatalog && hasCollections && allCollections.length > 0 && (
            <div className="flex gap-4 overflow-x-auto pb-4 custom-scrollbar mb-4">
              <button
                type="button"
                onClick={() => setSelectedCollectionId(null)}
                className="flex flex-col items-center gap-1 group flex-shrink-0 shrink-0 cursor-pointer"
              >
                <div
                  className={cn(
                    "w-24 h-20 rounded-xl overflow-hidden transition-all group-hover:shadow-md flex items-center justify-center bg-subtleBackground",
                    selectedCollectionId === null
                      ? "border-2 border-accent"
                      : "border border-border group-hover:border-accent/50"
                  )}
                >
                  <span className={cn(
                    "font-heading text-lg font-semibold",
                    selectedCollectionId === null ? "text-accent" : "text-primary/60 group-hover:text-primary"
                  )}>All</span>
                </div>
                <span
                  className={cn(
                    "font-body text-sm font-semibold transition-colors text-center mt-1",
                    selectedCollectionId === null
                      ? "text-accent"
                      : "text-primary/80 group-hover:text-primary"
                  )}
                >
                  All
                </span>
              </button>
              
              {allCollections.map((collection) => {
                const isActive = selectedCollectionId === collection._id.toString();
                // Only show collections that actually have images in this category
                const hasImagesInThisCategory = galleryData.some(img => img.collectionIds?.includes(collection._id.toString()));
                if (!hasImagesInThisCategory) return null;

                return (
                  <button
                    key={collection._id.toString()}
                    type="button"
                    onClick={() => setSelectedCollectionId(collection._id.toString())}
                    className="flex flex-col items-center gap-1 group flex-shrink-0 shrink-0 cursor-pointer"
                  >
                    <div
                      className={cn(
                        "w-24 h-20 rounded-xl overflow-hidden transition-all group-hover:shadow-md",
                        isActive
                          ? "border-2 border-accent"
                          : "border border-border group-hover:border-accent/50"
                      )}
                    >
                      <Image
                        src={collection.imageUrl || "/placeholder.png"}
                        alt={collection.name}
                        width={96}
                        height={80}
                        quality={90}
                        className="object-cover w-full h-full"
                      />
                    </div>
                    <span
                      className={cn(
                        "font-body text-sm font-semibold transition-colors text-center mt-1",
                        isActive
                          ? "text-accent"
                          : "text-primary/80 group-hover:text-primary"
                      )}
                    >
                      {collection.name}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {isLoadingCatalog ? (
            <div className="flex justify-center -my-32 scale-[0.4]">
              <Spinner />
            </div>
          ) : catalogImages.length > 0 ? (
            filteredCatalogImages.length > 0 ? (
              <div 
                ref={carouselRef}
                className="flex gap-4 overflow-x-auto pb-4 custom-scrollbar snap-x snap-mandatory"
              >
                {filteredCatalogImages.map((imgUrl, idx) => {
                  const isSelected = referenceImages.includes(imgUrl);
                  // Can't click unselected if at capacity
                  const isDisabled = !isSelected && isAtCapacity;

                  return (
                    <button
                      key={idx}
                      type="button"
                      data-image-url={imgUrl}
                      onClick={() => handleToggleCarouselImage(imgUrl)}
                      disabled={isDisabled}
                      className={`relative w-60 h-60 shrink-0 snap-center rounded-2xl overflow-hidden shadow-sm transition-all duration-300 ${
                        isSelected
                          ? "ring-4 ring-accent scale-95"
                          : "border border-border hover:brightness-110"
                      } ${isDisabled ? "opacity-40 cursor-not-allowed grayscale" : ""}`}
                    >
                      <Image
                        src={imgUrl}
                        alt="Catalog Inspiration"
                        fill
                        quality={90}
                        className={`object-cover ${isSelected ? "" : "opacity-90"}`}
                      />
                      {isSelected && (
                        <div className="absolute inset-0 bg-accent/20 flex items-center justify-center">
                          <div className="bg-white rounded-full p-2 shadow-lg">
                            <Check className="w-6 h-6 text-accent" />
                          </div>
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            ) : (
              <p className="text-sm text-primary/50 italic bg-subtleBackground p-4 rounded-xl text-center">
                No images available in this collection.
              </p>
            )
          ) : (
            <p className="text-sm text-primary/50 italic bg-subtleBackground p-4 rounded-xl text-center">
              No images available for this category yet.
            </p>
          )}
        </div>

        {/* SECURE MIDDLE FEEDBACK ZONE */}
        <div className="bg-subtleBackground p-4 rounded-xl border border-primary/10 flex flex-col md:flex-row items-center justify-between gap-4">
          <div>
            <p className="font-bold text-primary">
              Reference Capacity:{" "}
              <span className={isAtCapacity ? "text-red-500" : "text-accent"}>
                {currentTotal} / 3
              </span>
            </p>
            {catalogSelectedImagesCount > 0 && (
              <p className="text-xs text-primary/60 mt-1">
                {catalogSelectedImagesCount} catalog image(s) selected. You can
                upload up to {maxImages - currentTotal} of your own.
              </p>
            )}
            {designPrice > 0 && (
              <p className="text-sm font-semibold text-primary/80 mt-1 tabular-nums">
                Design: +${designPrice.toFixed(2)}
                {catalogSelectedImagesCount > 1 && (
                  <span className="text-xs font-normal text-primary/60"> · highest of your selected designs</span>
                )}
              </p>
            )}
          </div>
          {isAtCapacity && (
            <p className="text-sm font-semibold text-red-500 bg-red-50 px-3 py-1 rounded-full whitespace-nowrap">
              Maximum Reached
            </p>
          )}
        </div>

        {/* ROW 2: UPLOAD ZONE */}
        <div className="border-b border-primary/10 pb-10" data-field-name={`items.${itemIndex}.referenceImages`}>
          <h3 className="font-heading text-xl text-primary mb-2">
            Upload Your Idea
          </h3>
          <p className="text-sm text-primary/60 mb-4">
            Upload photos to show us your inspiration
          </p>

          <MultiImageUpload
            value={uploadedSelectedImages}
            onChange={(newUploads) => {
              const currentCatalogPicks = referenceImages.filter((url) =>
                catalogImages.includes(url),
              );
              setValue(
                ip("referenceImages"),
                [...currentCatalogPicks, ...newUploads],
                { shouldValidate: true },
              );
            }}
            maxImages={maxImages - catalogSelectedImagesCount}
          />
          {itemErrors?.referenceImages && (
            <p className="text-red-500 text-sm mt-4 flex items-center gap-1 font-medium bg-red-50 p-2 rounded-lg">
              <AlertCircle className="w-4 h-4 shrink-0" />{" "}
              {itemErrors.referenceImages.message}
            </p>
          )}
        </div>

        {/* ROW 2.5: Addons ZONE — hidden when no addons are configured for this category */}
        {activeCategoryId && allAddons.some((a: any) => Array.isArray(a.categoryIds) && a.categoryIds.includes(activeCategoryId)) && (
        <div className="border-b border-primary/10 pb-10">
          <h3 className="font-heading text-xl text-primary mb-2">
            Customize Your Creation
          </h3>
          <AddonSelector 
            categoryId={activeCategoryId}
            selectedAddons={selectedAddons}
            onChange={(decos) => setValue(ip("addons"), decos, { shouldValidate: true })}
            availableAddons={allAddons}
          />
        </div>
        )}
        
        {/* ROW 3: TEXT INPUTS — hidden for set/combo categories (no single cake surface to write on) */}
        <div className="space-y-6">
          {activeCategoryType !== "set" && activeCategoryType !== "combo" && (
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-border">
              <div className="flex items-center space-x-3">
                <Switch
                  id="inscription-toggle"
                  checked={showInscriptionInput}
                  onCheckedChange={(checked) => {
                    setShowInscriptionInput(checked);
                    if (!checked)
                      setValue(ip("details.textOnCake"), "", {
                        shouldValidate: true,
                      });
                  }}
                />
                <Label
                  htmlFor="inscription-toggle"
                  className="font-heading font-semibold text-lg cursor-pointer text-primary"
                >
                  Add Cake writing / Inscription{" "}
                  <span className="text-primary/50 text-base font-normal tracking-wide">
                    (Optional)
                  </span>
                </Label>
              </div>

              <div
                className={cn(
                  "grid transition-all duration-300 ease-in-out overflow-hidden",
                  showInscriptionInput
                    ? "grid-rows-[1fr] opacity-100 mt-4"
                    : "grid-rows-[0fr] opacity-0 mt-0",
                )}
              >
                <div className="min-h-0">
                  <p className="text-xs text-primary/60 mb-3 block">
                    Max 35 characters. Type exactly as you want it written.
                  </p>
                  <Controller
                    control={control}
                    name={ip("details.textOnCake")}
                    render={({ field }) => (
                      <div className="relative">
                        <Textarea
                          {...field}
                          maxLength={35}
                          placeholder="e.g. Happy 3rd Birthday Mia!"
                          className="resize-none h-20 text-primary bg-subtleBackground"
                        />
                        <span className="absolute bottom-2 right-2 text-xs text-primary/40 font-medium">
                          {field.value?.length || 0} / 35
                        </span>
                      </div>
                    )}
                  />
                </div>
              </div>
            </div>
          )}

          <div className="bg-white p-6 rounded-2xl shadow-sm border border-border">
            <label className="font-heading font-semibold text-lg mb-2 block text-primary">
              Your Design Ideas
            </label>
            <p className="text-xs text-primary/60 mb-4">
              Do you have any specific design instructions? Tell us about colors, themes, or any special ideas.
            </p>

            <div className="flex gap-3">
              <Button
                type="button"
                onClick={() => {
                  setDesignNotesSelection("no");
                  setValue(ip("details.designNotes"), "Same as on reference", { shouldValidate: true });
                }}
                className={`w-32 h-12 text-lg rounded-xl shadow-lg transition-all active:scale-95 ${
                  designNotesSelection === "no"
                    ? "shadow-primary/20 hover:shadow-primary/40"
                    : "bg-white border border-primary/20 text-primary/70 shadow-primary/10 hover:shadow-primary/20 hover:bg-subtleBackground"
                }`}
                variant={designNotesSelection === "no" ? "primary" : "outline"}
              >
                No
              </Button>

              <Button
                type="button"
                onClick={() => {
                  setDesignNotesSelection("yes");
                  if (designNotesWatcher === "Same as on reference") {
                    setValue(ip("details.designNotes"), "", { shouldValidate: false });
                  }
                }}
                className={`w-32 h-12 text-lg rounded-xl shadow-lg transition-all active:scale-95 ${
                  designNotesSelection === "yes"
                    ? "shadow-primary/20 hover:shadow-primary/40"
                    : "bg-white border border-primary/20 text-primary/70 shadow-primary/10 hover:shadow-primary/20 hover:bg-subtleBackground"
                }`}
                variant={designNotesSelection === "yes" ? "primary" : "outline"}
              >
                Yes
              </Button>
            </div>

            <div
              className={cn(
                "grid transition-all duration-300 ease-in-out overflow-hidden",
                designNotesSelection === "yes"
                  ? "grid-rows-[1fr] opacity-100 mt-4"
                  : "grid-rows-[0fr] opacity-0 mt-0",
              )}
            >
              <div className="min-h-0" data-field-name={`items.${itemIndex}.details.designNotes`}>
                <Controller
                  control={control}
                  name={ip("details.designNotes")}
                  render={({ field }) => (
                    <Textarea
                      {...field}
                      placeholder="I want a vintage heart style with heavy piping, mainly baby pink with white borders..."
                      className={`h-32 bg-subtleBackground ${itemErrors?.details?.designNotes ? "border-red-500 ring-1 ring-red-500" : ""}`}
                    />
                  )}
                />
                {itemErrors?.details?.designNotes && (
                  <p className="text-red-500 text-sm mt-3 flex items-center gap-1 font-medium">
                    <AlertCircle className="w-4 h-4 shrink-0" />{" "}
                    {itemErrors.details.designNotes.message}
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>  {/* end space-y-10 */}
    </div>
  );
}
