import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import type { Order } from "../../types";
import { getOrderById } from "../../services/orderService";
import { SuccessBurstIllustration } from "../../design-system/Illustrations";
import { Button } from "../../design-system/Button";
import { Skeleton, ErrorState } from "../../design-system/States";
import { PaymentStatusPill } from "../../design-system/StatusPill";
import { formatCurrency, formatTime } from "../../lib/utils";

export function OrderConfirmationPage() {
  const { orderId } = useParams();
  const [order, setOrder] = useState<Order | undefined | null>(undefined);

  useEffect(() => {
    (async () => {
      if (!orderId) { setOrder(null); return; }
      const o = await getOrderById(orderId);
      setOrder(o ?? null);
    })();
  }, [orderId]);

  if (order === undefined) return <div className="max-w-md mx-auto px-4 py-10"><Skeleton className="h-64 w-full" /></div>;
  if (order === null) return <ErrorState title="We can't confirm this order" description="If payment was deducted, it will be refunded automatically. Please contact staff for help." />;

  return (
    <div className="max-w-md mx-auto px-4 py-10 flex flex-col items-center text-center gap-5">
      <SuccessBurstIllustration size={100} />
      <div>
        <h1 className="font-extrabold text-2xl text-espresso">Order Confirmed!</h1>
        <p className="text-muted text-sm mt-1">We've sent this straight to the kitchen.</p>
      </div>

      <div className="w-full rounded-xl2 border border-border bg-surface p-5 flex flex-col gap-3 text-left">
        <div className="flex justify-between"><span className="text-muted text-sm">Order number</span><span className="font-bold text-espresso">{order.orderNumber}</span></div>
        {order.tableLabel && <div className="flex justify-between"><span className="text-muted text-sm">Table</span><span className="font-bold text-espresso">{order.tableLabel}</span></div>}
        <div className="flex justify-between"><span className="text-muted text-sm">Amount</span><span className="font-bold text-espresso tabular">{formatCurrency(order.total)}</span></div>
        <div className="flex justify-between items-center"><span className="text-muted text-sm">Payment</span><PaymentStatusPill status={order.paymentStatus} /></div>
        {order.estimatedReadyAt && (
          <div className="flex justify-between"><span className="text-muted text-sm">Est. ready by</span><span className="font-bold text-espresso">{formatTime(order.estimatedReadyAt)}</span></div>
        )}
      </div>

      <div className="w-full rounded-xl2 bg-cream p-4 text-left">
        <p className="text-sm font-bold text-espresso mb-2">What's next</p>
        <ol className="text-sm text-muted flex flex-col gap-1 list-decimal list-inside">
          <li>Our kitchen starts preparing your order.</li>
          <li>You'll see live status on the tracking page.</li>
          <li>We'll let you know the moment it's ready.</li>
        </ol>
      </div>

      <div className="flex gap-3 w-full">
        <Link to={`/orders/${order.id}/track`} className="flex-1"><Button fullWidth>Track My Order</Button></Link>
        <Link to="/discover" className="flex-1"><Button variant="secondary" fullWidth>Order More</Button></Link>
      </div>
    </div>
  );
}
