import type { Order, PaymentMethod } from "../types";
import { simulateLatency } from "../lib/utils";
import { apiPostAuthed } from "./apiClient";

const processedCallbacks = new Set<string>();

export interface PaymentResult {
  status: "PAID" | "FAILED" | "PENDING";
  reference: string;
}

interface RazorpayCreateOrderOut {
  razorpay_order_id: string;
  amount: number;
  currency: string;
  key_id: string;
}

interface RazorpayHandlerResponse {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
}

interface RazorpayCheckoutOptions {
  key: string;
  amount: number;
  currency: string;
  order_id: string;
  name: string;
  description?: string;
  prefill?: { name?: string };
  theme?: { color?: string };
  // Restricts which payment methods the widget shows, regardless of what's
  // enabled on the Razorpay account — Cash isn't a Razorpay method at all
  // (handled entirely outside the gateway, see the CASH branch below).
  method?: { card?: boolean; upi?: boolean; netbanking?: boolean; wallet?: boolean; paylater?: boolean; emi?: boolean };
  handler: (response: RazorpayHandlerResponse) => void;
  modal?: { ondismiss?: () => void };
}
interface RazorpayCheckoutInstance {
  open: () => void;
}
declare global {
  interface Window {
    Razorpay?: new (options: RazorpayCheckoutOptions) => RazorpayCheckoutInstance;
  }
}

let razorpayScriptPromise: Promise<void> | null = null;

/** Loads Razorpay's own checkout widget script once and reuses the promise
 * on subsequent calls — this is their real embed, required to open their
 * actual (test-mode) payment UI; there's no way around loading it from
 * their CDN to use their product. */
function loadRazorpayScript(): Promise<void> {
  if (window.Razorpay) return Promise.resolve();
  if (razorpayScriptPromise) return razorpayScriptPromise;
  razorpayScriptPromise = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve();
    script.onerror = () => {
      razorpayScriptPromise = null;
      reject(new Error("Couldn't load the payment gateway. Please check your connection and try again."));
    };
    document.body.appendChild(script);
  });
  return razorpayScriptPromise;
}

/** Real (Razorpay test-mode) gateway integration for UPI/Card — the backend
 * creates a real Razorpay order from the order's own stored total (never a
 * client-supplied amount), this opens Razorpay's actual checkout widget,
 * and the backend cryptographically verifies the resulting signature before
 * ever marking anything paid. The frontend never decides "this succeeded"
 * on its own — same principle as every other money-related check in this
 * app (pricing, nutrition, availability) always being server-verified. */
export async function initiateAndVerifyPayment(order: Order, method: PaymentMethod): Promise<PaymentResult> {
  if (method === "CASH") {
    // Cash is confirmed later by staff (Screen 24), not here.
    return simulateLatency({ status: "PENDING", reference: `CASH-${order.orderNumber}` }, { ms: 300 });
  }

  await loadRazorpayScript();
  const rpOrder = await apiPostAuthed<RazorpayCreateOrderOut>(`/api/payments/razorpay/order/${order.id}`, {});

  return new Promise<PaymentResult>((resolve) => {
    const checkout = new window.Razorpay!({
      key: rpOrder.key_id,
      amount: rpOrder.amount,
      currency: rpOrder.currency,
      order_id: rpOrder.razorpay_order_id,
      name: "Crème & Crumb",
      description: `Order ${order.orderNumber}`,
      prefill: { name: order.customerName },
      theme: { color: "#D97757" },
      method: { card: true, upi: true, netbanking: false, wallet: false, paylater: false, emi: false },
      handler: (response) => {
        // Idempotency (duplicate-callback guarding) is handled by the
        // caller — PaymentPage.tsx already runs every result through
        // handleWebhookCallback before acting on it, same as before.
        apiPostAuthed<{ payment_status: Order["paymentStatus"] }>("/api/payments/razorpay/verify", {
          order_id: order.id,
          razorpay_order_id: response.razorpay_order_id,
          razorpay_payment_id: response.razorpay_payment_id,
          razorpay_signature: response.razorpay_signature,
        })
          .then((verified) => resolve({
            status: verified.payment_status === "PAID" ? "PAID" : "FAILED",
            reference: response.razorpay_payment_id,
          }))
          .catch(() => resolve({ status: "FAILED", reference: response.razorpay_payment_id }));
      },
      modal: {
        // Customer closed the widget without completing payment.
        ondismiss: () => resolve({ status: "FAILED", reference: `CANCELLED-${Date.now()}` }),
      },
    });
    checkout.open();
  });
}

/** Idempotent webhook-callback handler stand-in: duplicate callbacks for the
 * same reference are safely ignored rather than double-processed. */
export function handleWebhookCallback(reference: string): boolean {
  if (processedCallbacks.has(reference)) return false; // already processed
  processedCallbacks.add(reference);
  return true;
}
