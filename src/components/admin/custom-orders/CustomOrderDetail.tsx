"use client";

import { useMemo, useRef, useState } from "react";
import { FloatingActionBar } from "@/components/admin/FloatingActionBar";
import { OrderDetailShell } from "@/components/admin/orders/OrderDetailShell";
import { DashboardGlassCard } from "@/components/admin/dashboard/DashboardGlassCard";
import { Wallet } from "lucide-react";
import { CustomOrderMobileBar } from "./CustomOrderMobileBar";
import type { DeepPartial } from "ai";
import { useRouter } from "next/navigation";
import { CustomOrder, IShape } from "@/types";
import { normalizeCustomOrder } from "@/lib/normalizeCustomOrder";
import { useAlert } from "@/contexts/AlertContext";
import { CustomOrderDetailHeader } from "./CustomOrderDetailHeader";
import { CustomOrderSpecsForm } from "./CustomOrderSpecsForm";
import { CustomOrderContactForm } from "./CustomOrderContactForm";
import { CustomOrderLogisticsForm } from "./CustomOrderLogisticsForm";
import { QuickMessageCard } from "./QuickMessageCard";
import { QuotePropositionCard } from "./QuotePropositionCard";
import { ConvertReceiptPromptDialog } from "./ConvertReceiptPromptDialog";
import { ConfirmationModal } from "@/components/ui/ConfirmationModal";
import type { QuoteSuggestion } from "@/lib/ai/schemas/quoteSuggestion";
import {
  appendCloudinaryUploadPreset,
  cloudinaryUploadUrl,
} from "@/lib/cloudinaryClient";

interface CustomOrderDetailProps {
  initialOrder: CustomOrder;
  shapes?: IShape[];
}

export default function CustomOrderDetail({ initialOrder, shapes = [] }: CustomOrderDetailProps) {
  const router = useRouter();
  const { showAlert } = useAlert();
  // Normalize legacy flat requests into the canonical multi-item shape.
  const [order, setOrder] = useState<CustomOrder>(() =>
    normalizeCustomOrder(initialOrder)
  );
  const [isSaving, setIsSaving] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [isConverting, setIsConverting] = useState(false);
  const [isConvertModalOpen, setIsConvertModalOpen] = useState(false);
  const [receiptPromptOrderId, setReceiptPromptOrderId] = useState<string | null>(null);
  // Holds the converted Order's id + secure token so we can build the Payment Hub link.
  const [convertedInfo, setConvertedInfo] = useState<{
    orderId: string;
    paymentToken?: string;
  } | null>(
    initialOrder.convertedOrderId
      ? { orderId: initialOrder.convertedOrderId }
      : null
  );
  const [expectedMethod, setExpectedMethod] = useState<'cash' | 'e-transfer'>(
    initialOrder.paymentPreference ?? 'e-transfer'
  );

  type SavedDraft = {
    order: CustomOrder;
    expectedMethod: "cash" | "e-transfer";
  };

  const savedDraftRef = useRef<SavedDraft>({
    order: normalizeCustomOrder(initialOrder),
    expectedMethod: initialOrder.paymentPreference ?? "e-transfer",
  });

  const serializeDraft = (draft: SavedDraft) =>
    JSON.stringify({
      order: draft.order,
      expectedMethod: draft.expectedMethod,
    });

  const isDirty =
    order.status !== "converted" &&
    serializeDraft({ order, expectedMethod }) !==
      serializeDraft(savedDraftRef.current);

  const items = order.items ?? [];

  const agreedPriceTotal = useMemo(
    () =>
      (order.items ?? []).reduce(
        (sum, it) => sum + (Number(it.agreedPrice) || 0),
        0
      ),
    [order.items]
  );

  const approximatePriceTotal = useMemo(
    () =>
      (order.items ?? []).reduce(
        (sum, it) => sum + (Number(it.approximatePrice) || 0),
        0
      ),
    [order.items]
  );

  const handleFieldChange = (field: string, value: any) => {
    setOrder((prev) => ({ ...prev, [field]: value }));
  };

  const handleItemChange = (index: number, field: string, value: any) => {
    setOrder((prev) => {
      const nextItems = [...(prev.items ?? [])];
      if (!nextItems[index]) return prev;
      if (field === "__patch") {
        nextItems[index] = { ...nextItems[index], ...value };
      } else {
        nextItems[index] = { ...nextItems[index], [field]: value };
      }
      return { ...prev, items: nextItems };
    });
  };

  const handleConvertClick = () => {
    if (!agreedPriceTotal || isNaN(Number(agreedPriceTotal))) {
      showAlert(
        "Please enter a valid agreed price for at least one item before converting.",
        "error"
      );
      return;
    }
    setIsConvertModalOpen(true);
  };

  const handleConvertConfirm = async () => {
    setIsConvertModalOpen(false);
    setIsConverting(true);
    try {
      const res = await fetch(`/api/admin/custom-orders/${order._id}/convert`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          // Per-item agreed prices (convert route sums these into totalAmount).
          items: (order.items ?? []).map((it) => ({
            id: it.id,
            agreedPrice: Number(it.agreedPrice) || 0,
            ...(it.designQuote != null && !Number.isNaN(Number(it.designQuote))
              ? { designQuote: Number(it.designQuote) }
              : {}),
          })),
          // Legacy single-price fallback for single-item requests.
          agreedPrice: agreedPriceTotal,
          expectedMethod,
          // Forward any logistics edits the admin made before converting
          date: order.date,
          timeSlot: order.timeSlot,
          deliveryMethod: order.deliveryMethod,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to convert");

      setConvertedInfo({ orderId: data.newOrderId, paymentToken: data.paymentToken });
      setOrder((prev) => ({
        ...prev,
        status: "converted",
        convertedOrderId: data.newOrderId,
      }));
      showAlert("Order converted successfully!", "success");
      if (data.newOrderId) setReceiptPromptOrderId(String(data.newOrderId));
    } catch (err: any) {
      console.error(err);
      showAlert("Conversion failed: " + err.message, "error");
    } finally {
      setIsConverting(false);
    }
  };

  const handleCopyPaymentLink = async () => {
    // Prefer the freshly-converted order; fall back to a previously converted one.
    const orderId = convertedInfo?.orderId ?? order.convertedOrderId;

    if (!orderId) {
      showAlert(
        "This request hasn't been converted to an order yet. Convert and price it before sharing a payment link.",
        "error"
      );
      return;
    }

    let token = convertedInfo?.paymentToken;

    // Reload case: token isn't in memory, so pull it from the converted Order document.
    if (!token) {
      try {
        const res = await fetch(`/api/admin/orders/${orderId}`);
        if (res.ok) {
          const data = await res.json();
          token = data?.paymentToken;
          if (token) {
            setConvertedInfo({ orderId, paymentToken: token });
          }
        }
      } catch (err) {
        console.error("Failed to fetch payment token:", err);
      }
    }

    if (!token) {
      showAlert(
        "Payment token is missing for this order. Unable to build a secure payment link.",
        "error"
      );
      return;
    }

    const link = `${window.location.origin}/pay/${orderId}?token=${token}`;

    try {
      await navigator.clipboard.writeText(link);
      showAlert("Payment link copied to clipboard!", "success");
    } catch (err) {
      console.error("Clipboard write failed:", err);
      showAlert("Failed to copy the payment link to clipboard.", "error");
    }
  };

  const handleItemImageUpload = async (index: number, files: FileList) => {
    setIsUploading(true);
    const uploadPromises = Array.from(files).map(async (file) => {
      const formData = new FormData();
      formData.append("file", file);
      appendCloudinaryUploadPreset(formData);

      const res = await fetch(
        cloudinaryUploadUrl("image"),
        { method: "POST", body: formData }
      );

      if (!res.ok) throw new Error("Upload failed");
      const data = await res.json();
      return data.secure_url;
    });

    try {
      const urls = await Promise.all(uploadPromises);
      setOrder((prev) => {
        const nextItems = [...(prev.items ?? [])];
        if (!nextItems[index]) return prev;
        nextItems[index] = {
          ...nextItems[index],
          referenceImages: [
            ...(nextItems[index].referenceImages || []),
            ...urls,
          ],
        };
        return { ...prev, items: nextItems };
      });
      showAlert("Images uploaded!", "success");
    } catch (err) {
      console.error(err);
      showAlert("Failed to upload one or more images", "error");
    } finally {
      setIsUploading(false);
    }
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const res = await fetch(`/api/admin/custom-orders/${order._id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...order,
          agreedPriceTotal,
          approximatePriceTotal,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to save changes");
      }

      showAlert("Custom Request updated successfully!", "success");
      savedDraftRef.current = {
        order: structuredClone(order),
        expectedMethod,
      };
      router.refresh();
    } catch (err: any) {
      console.error(err);
      showAlert(err.message || "An error occurred during save", "error");
    } finally {
      setIsSaving(false);
    }
  };

  const handleApplyQuoteSuggestion = (suggestion: QuoteSuggestion) => {
    setOrder((prev) => {
      const nextItems = [...(prev.items ?? [])];

      for (const suggested of suggestion.items) {
        const index = nextItems.findIndex((item) => item.id === suggested.itemId);
        if (index === -1) continue;

        nextItems[index] = {
          ...nextItems[index],
          agreedPrice:
            suggested.suggestedBasePrice + suggested.suggestedDesignQuote,
          designQuote: suggested.suggestedDesignQuote,
        };
      }

      return { ...prev, items: nextItems };
    });

    showAlert(
      "AI quote applied to the form. Review the numbers, then save when ready.",
      "success"
    );
  };

  const restoreSavedDraft = () => {
    const saved = savedDraftRef.current;
    setOrder(structuredClone(saved.order));
    setExpectedMethod(saved.expectedMethod);
  };

  const canSuggestQuote = order.status === "pending_review";

  return (
    <>
      <OrderDetailShell
        mobileAsideFirst
        asideStickyClassName="lg:top-44"
        stackClassName="space-y-4 sm:space-y-6"
        gapClassName="gap-4 sm:gap-6"
        header={
          <CustomOrderDetailHeader
            id={order._id}
            status={order.status}
            agreedPrice={agreedPriceTotal}
            onPriceChange={(price) => {
              // With a single item the header stays an editable shortcut; with
              // multiple items pricing happens per-item in the specs form.
              if (items.length === 1) handleItemChange(0, "agreedPrice", price);
            }}
            readOnlyPrice={items.length !== 1}
            isSaving={isSaving}
            isConverting={isConverting}
            onConvert={handleConvertClick}
            isConverted={order.status === "converted"}
            onCopyPaymentLink={handleCopyPaymentLink}
          />
        }
        main={
          <>
            {canSuggestQuote && (
              <QuotePropositionCard
                customOrderId={order._id}
                items={items}
                onApply={handleApplyQuoteSuggestion}
              />
            )}
            <CustomOrderSpecsForm
              order={order}
              shapes={shapes}
              onItemChange={handleItemChange}
              onOrderChange={handleFieldChange}
              onItemImageUpload={handleItemImageUpload}
              isUploading={isUploading}
              agreedPriceTotal={agreedPriceTotal}
            />
            <QuickMessageCard order={order} convertedInfo={convertedInfo} />
          </>
        }
        aside={
          <>
            <CustomOrderContactForm
              contact={order.contact}
              onChange={handleFieldChange}
            />
            <DashboardGlassCard>
              <h2 className="mb-4 flex items-center gap-2 font-heading text-lg font-semibold text-primary">
                <Wallet className="h-4 w-4 text-primary/70" aria-hidden />
                Payment Preference
              </h2>
              <p className="text-sm font-medium text-primary">
                {order.paymentPreference === "cash"
                  ? "Cash at Pickup"
                  : order.paymentPreference === "e-transfer"
                    ? "E-Transfer"
                    : "Not specified"}
              </p>
              <p className="mt-1 text-xs text-primary/60">
                {order.paymentPreference === "cash"
                  ? "Customer will pay the full amount in cash at pickup."
                  : order.paymentPreference === "e-transfer"
                    ? "Customer will pay the full amount via e-transfer the day before pickup."
                    : "Customer did not select a payment method (legacy request)."}
              </p>
            </DashboardGlassCard>
            <CustomOrderLogisticsForm
              order={order}
              onChange={handleFieldChange}
            />
          </>
        }
        notes={null}
        mobileBar={
          <CustomOrderMobileBar
            isDirty={isDirty}
            isSaving={isSaving}
            isConverting={isConverting}
            isConverted={order.status === "converted"}
            onSave={() => void handleSave()}
            onDiscard={restoreSavedDraft}
            onConvert={handleConvertClick}
            onCopyPaymentLink={handleCopyPaymentLink}
          />
        }
      />

      <div className="hidden lg:contents">
        <FloatingActionBar
          isDirty={isDirty}
          isSaving={isSaving}
          onDiscard={restoreSavedDraft}
          onSave={handleSave}
          className="xl:left-64"
        />
      </div>

      <ConfirmationModal
        isOpen={isConvertModalOpen}
        onClose={() => setIsConvertModalOpen(false)}
        onConfirm={handleConvertConfirm}
        title="Convert to Order"
        confirmText="Confirm Conversion"
        variant="primary"
      >
        <p className="mb-4">
          Converting with agreed price of{" "}
          <strong>${agreedPriceTotal.toFixed(2)}</strong>. The customer selected{" "}
          <strong>
            {order.paymentPreference === "cash" ? "Cash at Pickup" : "E-Transfer"}
          </strong>
          . Confirm or override the payment method:
        </p>
        <div className="flex flex-col gap-2">
          {(["e-transfer", "cash"] as const).map((method) => (
            <label
              key={method}
              className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${expectedMethod === method
                  ? "border-accent bg-accent/5 text-accent font-semibold"
                  : "border-border bg-card-background text-primary/70"
                }`}
            >
              <input
                type="radio"
                name="expectedMethod"
                value={method}
                checked={expectedMethod === method}
                onChange={() => setExpectedMethod(method)}
                className="accent-accent w-4 h-4"
              />
              {method === "e-transfer" ? "E-Transfer" : "Cash at Pickup"}
            </label>
          ))}
        </div>
        <p className="mt-3 text-xs text-primary/50">
          The customer will receive an email with the corresponding payment
          instructions.
        </p>
      </ConfirmationModal>

      <ConvertReceiptPromptDialog
        orderId={receiptPromptOrderId}
        onClose={() => setReceiptPromptOrderId(null)}
        onDownload={(orderId) => {
          setReceiptPromptOrderId(null);
          router.push(`/bakery-manufacturing-orders/orders/${orderId}?receipt=1`);
        }}
      />
    </>
  );
}
