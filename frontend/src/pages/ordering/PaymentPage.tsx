import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import type { Order } from "../../types";
import { getOrderById, markOrderPayment } from "../../services/orderService";
import { initiateAndVerifyPayment, handleWebhookCallback } from "../../services/paymentService";
import { Button } from "../../design-system/Button";
import { ErrorState, SuccessState } from "../../design-system/States";
import { Skeleton } from "../../design-system/States";
import { formatCurrency } from "../../lib/utils";
import { Loader2, ShieldCheck } from "lucide-react";

type Phase = "loading" | "ready" | "processing" | "pending-cash" | "success" | "failed";

export function PaymentPage() {
  const { orderId } = useParams();
  const navigate = useNavigate();
  const [order, setOrder] = useState<Order | undefined>();
  const [phase, setPhase] = useState<Phase>("loading");
  const processedRef = useRef(false); // idempotency guard against double-submit / duplicate callbacks

  useEffect(() => {
    (async () => {
      if (!orderId) return;
      const o = await getOrderById(orderId);
      setOrder(o);
      setPhase(o ? "ready" : "failed");
    })();
  }, [orderId]);

  async function pay() {
    if (!order) return;
    setPhase("processing");
    const result = await initiateAndVerifyPayment(order, order.paymentMethod ?? "UPI");
    const isNewCallback = handleWebhookCallback(result.reference);
    if (!isNewCallback && processedRef.current) return; // duplicate callback safely ignored
    processedRef.current = true;

    if (result.status === "PAID") {
      await markOrderPayment(order.id, "PAID", order.paymentMethod);
      setPhase("success");
      setTimeout(() => navigate(`/order-confirmation/${order.id}`, { replace: true }), 900);
    } else if (result.status === "PENDING") {
      await markOrderPayment(order.id, "PENDING", order.paymentMethod);
      setPhase("pending-cash");
    } else {
      await markOrderPayment(order.id, "FAILED", order.paymentMethod);
      setPhase("failed");
    }
  }

  if (phase === "loading") return <div className="max-w-md mx-auto px-4 py-10"><Skeleton className="h-48 w-full" /></div>;
  if (!order) return <ErrorState title="Order not found" description="We couldn't locate this order." />;

  if (phase === "success") {
    return <SuccessState title="Payment successful" description={`${formatCurrency(order.total)} received for ${order.orderNumber}.`} />;
  }

  if (phase === "pending-cash") {
    return (
      <SuccessState
        title="Order placed — pay at counter"
        description={`Please pay ${formatCurrency(order.total)} in cash when your order is ready.`}
        action={<Button onClick={() => navigate(`/order-confirmation/${order.id}`, { replace: true })}>View Order</Button>}
      />
    );
  }

  if (phase === "failed") {
    return (
      <ErrorState
        title="Payment failed"
        description="Your bank or payment provider declined this transaction. No amount has been charged."
        onRetry={() => { processedRef.current = false; pay(); }}
      />
    );
  }

  return (
    <div className="max-w-md mx-auto px-4 py-10 flex flex-col gap-6">
      <div className="rounded-xl2 border border-border bg-surface p-6 flex flex-col gap-4">
        <div className="flex items-center gap-2 text-success text-sm font-semibold">
          <ShieldCheck size={16} /> Secure payment
        </div>
        <div>
          <p className="text-xs text-muted">Order reference</p>
          <p className="font-bold text-espresso">{order.orderNumber}</p>
        </div>
        <div>
          <p className="text-xs text-muted">Amount payable</p>
          <p className="font-extrabold text-3xl text-espresso tabular">{formatCurrency(order.total)}</p>
        </div>
        <p className="text-sm text-muted">Paying via <span className="font-semibold text-espresso">{order.paymentMethod}</span></p>
      </div>

      {phase === "processing" ? (
        <div className="flex items-center justify-center gap-2 text-espresso py-4">
          <Loader2 className="animate-spin" size={18} /> Verifying payment with your bank…
        </div>
      ) : (
        <Button size="lg" onClick={pay}>
          {order.paymentMethod === "CASH" ? "Place Order" : `Pay ${formatCurrency(order.total)}`}
        </Button>
      )}
    </div>
  );
}
