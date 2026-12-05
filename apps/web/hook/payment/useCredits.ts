"use client";

import { useState, useCallback } from "react";
import { toast } from "sonner";
import { trpc } from "@/trpc/client";

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, any>) => {
      open: () => void;
      on: (event: string, handler: (response: any) => void) => void;
    };
  }
}

let razorpayScriptPromise: Promise<boolean> | null = null;

function loadRazorpayScript(): Promise<boolean> {
  if (typeof window === "undefined") return Promise.resolve(false);
  if (window.Razorpay) return Promise.resolve(true);

  if (!razorpayScriptPromise) {
    razorpayScriptPromise = new Promise<boolean>((resolve) => {
      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.async = true;
      script.onload = () => resolve(true);
      script.onerror = () => {
        razorpayScriptPromise = null;
        resolve(false);
      };
      document.body.appendChild(script);
    });
  }

  return razorpayScriptPromise;
}

export function useCredits(enabled = true) {
  const utils = trpc.useUtils();
  const [purchasingPackId, setPurchasingPackId] = useState<string | null>(null);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);

  const packsQuery = trpc.payment.getPacks.useQuery(undefined, {
    enabled,
    staleTime: 60_000,
  });

  const summaryQuery = trpc.payment.getCreditsSummary.useQuery(undefined, {
    enabled,
  });

  const createOrderMutation = trpc.payment.createOrder.useMutation();
  const verifyPaymentMutation = trpc.payment.verifyPayment.useMutation();
  const markOrderFailedMutation = trpc.payment.markOrderFailed.useMutation();

  const buyPack = useCallback(
    async (packId: string, prefill?: { name?: string; email?: string }) => {
      setPurchasingPackId(packId);
      setCheckoutError(null);
      try {
        const scriptLoaded = await loadRazorpayScript();
        if (!scriptLoaded || !window.Razorpay) {
          const msg =
            "Unable to load Razorpay checkout script. Please check your connection or ad-blocker and try again.";
          setCheckoutError(msg);
          toast.error(msg);
          setPurchasingPackId(null);
          return;
        }

        const order = await createOrderMutation.mutateAsync({ packId });
        if (!order || !order.razorpayOrderId || !order.keyId) {
          throw new Error(
            "Payment order is missing required Razorpay configuration (keyId or orderId).",
          );
        }

        const rzp = new window.Razorpay({
          key: order.keyId,
          amount: order.amountPaise,
          currency: order.currency,
          name: "Zuri AI",
          description: `${order.pack.name} (${order.pack.credits.toLocaleString()} credits)`,
          order_id: order.razorpayOrderId,
          prefill: {
            name: prefill?.name ?? "",
            email: prefill?.email ?? "",
          },
          theme: {
            color: "#3b82f6",
          },
          handler: async (response: {
            razorpay_order_id: string;
            razorpay_payment_id: string;
            razorpay_signature: string;
          }) => {
            try {
              const verified = await verifyPaymentMutation.mutateAsync({
                razorpayOrderId: response.razorpay_order_id,
                razorpayPaymentId: response.razorpay_payment_id,
                razorpaySignature: response.razorpay_signature,
              });
              if (!verified) {
                throw new Error("Payment verification returned no result.");
              }
              await utils.payment.getCreditsSummary.invalidate();
              toast.success(
                `Added ${verified.creditsAdded.toLocaleString()} credits! New balance: ${verified.balance.toLocaleString()}`,
              );
            } catch (err: any) {
              console.error("[useCredits] verifyPayment error:", err);
              const msg =
                err?.message ??
                "Payment verification failed. Please contact support.";
              setCheckoutError(msg);
              toast.error(msg);
            } finally {
              setPurchasingPackId(null);
            }
          },
          modal: {
            ondismiss: async () => {
              try {
                await markOrderFailedMutation.mutateAsync({
                  razorpayOrderId: order.razorpayOrderId,
                });
                await utils.payment.getCreditsSummary.invalidate();
              } catch {
                // ignore cleanup errors
              } finally {
                setPurchasingPackId(null);
              }
            },
          },
        });

        rzp.on("payment.failed", async (resp: any) => {
          console.error("[useCredits] Razorpay payment.failed:", resp);
          try {
            await markOrderFailedMutation.mutateAsync({
              razorpayOrderId: order.razorpayOrderId,
            });
            await utils.payment.getCreditsSummary.invalidate();
          } catch {
            // ignore
          } finally {
            setPurchasingPackId(null);
            const msg =
              resp?.error?.description ?? "Payment failed. Please try again.";
            setCheckoutError(msg);
            toast.error(msg);
          }
        });

        rzp.open();
      } catch (err: any) {
        console.error("[useCredits] Checkout initiation error:", err);
        const msg = err?.message ?? "Failed to initiate checkout.";
        setCheckoutError(msg);
        setPurchasingPackId(null);
        toast.error(msg);
      }
    },
    [
      createOrderMutation,
      markOrderFailedMutation,
      utils.payment.getCreditsSummary,
      verifyPaymentMutation,
    ],
  );

  return {
    packs: packsQuery.data ?? [],
    isLoadingPacks: packsQuery.isLoading,
    balance: summaryQuery.data?.balance ?? 0,
    orders: summaryQuery.data?.orders ?? [],
    ledger: summaryQuery.data?.ledger ?? [],
    isLoadingSummary: summaryQuery.isLoading,
    purchasingPackId,
    checkoutError,
    isVerifying: verifyPaymentMutation.isPending,
    buyPack,
    refetchSummary: summaryQuery.refetch,
  };
}
