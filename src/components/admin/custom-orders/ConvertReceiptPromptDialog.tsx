"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { FileDown, X } from "lucide-react";
import { Button } from "@/components/ui/Button";

type ConvertReceiptPromptDialogProps = {
  orderId: string | null;
  onDownload: (orderId: string) => void;
  onClose: () => void;
};

/** Offered once a custom request becomes an order: open its confirmation receipt now or stay. */
export function ConvertReceiptPromptDialog({
  orderId,
  onDownload,
  onClose,
}: ConvertReceiptPromptDialogProps) {
  return (
    <Dialog.Root open={orderId !== null} onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/50 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-primary/15 bg-background/95 p-5 shadow-lg backdrop-blur-xl backdrop-saturate-150 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 sm:p-6">
          <div className="flex items-start gap-3 pr-10">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent/10">
              <FileDown className="h-5 w-5 text-accent" aria-hidden />
            </div>
            <div className="min-w-0">
              <Dialog.Title className="font-heading text-lg font-semibold text-primary">
                Order created
              </Dialog.Title>
              <Dialog.Description className="mt-1 text-sm text-primary/70">
                Download the order confirmation now? It opens on the new order page.
              </Dialog.Description>
            </div>
          </div>

          <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="secondary"
              onClick={onClose}
              className="h-11 rounded-xl sm:h-10"
            >
              Stay Here
            </Button>
            <Button
              type="button"
              variant="primary"
              onClick={() => orderId && onDownload(orderId)}
              className="h-11 gap-2 rounded-xl sm:h-10"
            >
              <FileDown className="h-4 w-4 shrink-0" aria-hidden />
              Download Confirmation
            </Button>
          </div>

          <Dialog.Close asChild>
            <button
              type="button"
              aria-label="Close"
              className="absolute right-2 top-2 flex h-11 w-11 items-center justify-center rounded-xl text-primary/60 transition-colors hover:bg-primary/5 hover:text-primary"
            >
              <X className="h-4 w-4 shrink-0" aria-hidden />
            </button>
          </Dialog.Close>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
