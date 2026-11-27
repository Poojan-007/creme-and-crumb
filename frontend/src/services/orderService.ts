import type { CartItem, Order, OrderStatus } from "../types";
import { orders } from "../mocks/orders";
import { simulateLatency } from "../lib/utils";
import { isDishActuallyAvailable } from "./catalogService";
import { getDishById } from "../mocks/dishes";
import { apiGetAuthed, apiGetAuthedStaff, apiPatchAuthed, apiPatchAuthedStaff, apiPost, apiPostAuthed, apiPostAuthedStaff, getToken } from "./apiClient";

const listeners = new Map<string, Set<(o: Order) => void>>();

export interface AuditEntry { id: string; orderId: string; action: string; staffName: string; timestamp: string; }
const auditLog: AuditEntry[] = [];

interface ApiOrderEvent { id: string; order_id: string; action: string; staff_name: string; created_at: string; }
function toAuditEntry(e: ApiOrderEvent): AuditEntry {
  return { id: e.id, orderId: e.order_id, action: e.action, staffName: e.staff_name, timestamp: e.created_at };
}

/** Branches on the order id's rord-/ord- prefix, same as updateOrderStatus
 * and cancelOrder below — a real order's audit trail lives in the real
 * backend, a mock order's in the in-memory mock log. */
export async function getAuditLog(orderId?: string): Promise<AuditEntry[]> {
  if (orderId && isRealOrderId(orderId)) {
    const events = await apiGetAuthedStaff<ApiOrderEvent[]>(`/api/staff/orders/audit?order_id=${encodeURIComponent(orderId)}`);
    return events.map(toAuditEntry);
  }
  const list = orderId ? auditLog.filter((a) => a.orderId === orderId) : auditLog;
  return simulateLatency([...list].sort((a, b) => +new Date(b.timestamp) - +new Date(a.timestamp)));
}

/** Staff/admin order views (kitchen board, receptionist, admin dashboards)
 * — still mock-backed, since staff login isn't wired to the real backend
 * yet. Customer-facing "my own orders" goes through getMyOrders instead. */
export async function getOrders(filter?: { status?: OrderStatus; customerId?: string }): Promise<Order[]> {
  let list = [...orders];
  if (filter?.status) list = list.filter((o) => o.status === filter.status);
  if (filter?.customerId) list = list.filter((o) => o.customerId === filter.customerId);
  return simulateLatency(list.sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt)));
}

/** All real orders, for staff pages that are wired to the real backend
 * (kitchen board, receptionist order view) — distinct from getOrders above,
 * which stays mock-only for pages not yet wired up (admin dashboards). */
export async function getStaffOrders(filter?: { status?: OrderStatus }): Promise<Order[]> {
  const query = filter?.status ? `?status=${encodeURIComponent(filter.status)}` : "";
  const list = await apiGetAuthedStaff<ApiOrder[]>(`/api/staff/orders${query}`);
  return list.map(toOrder);
}

// --- Real backend (authenticated customer) order history -------------------

interface ApiOrderItem {
  line_id: string; dish_id: string; dish_name: string; image: string;
  portion_id: string; portion_label: string; quantity: number; unit_price: number;
  customizations: Order["items"][number]["customizations"]; notes: string | null;
}
interface ApiOrder {
  id: string; order_number: string; table_id: string | null; table_label: string | null;
  customer_id: string; customer_name: string; is_guest: boolean;
  items: ApiOrderItem[]; subtotal: number;
  discount: { code: string; label: string; amount: number } | null;
  tax: number; total: number; status: OrderStatus;
  payment_status: Order["paymentStatus"]; payment_method: Order["paymentMethod"] | null;
  created_at: string; updated_at: string; estimated_ready_at: string | null;
  reward_points_earned: number | null; reviewed: boolean;
}

function toOrder(api: ApiOrder): Order {
  return {
    id: api.id,
    orderNumber: api.order_number,
    tableId: api.table_id ?? undefined,
    tableLabel: api.table_label ?? undefined,
    customerId: api.customer_id,
    customerName: api.customer_name,
    isGuest: api.is_guest,
    items: api.items.map((i) => ({
      lineId: i.line_id, dishId: i.dish_id, dishName: i.dish_name, image: i.image,
      portionId: i.portion_id, portionLabel: i.portion_label, quantity: i.quantity,
      unitPrice: i.unit_price, customizations: i.customizations, notes: i.notes ?? undefined,
    })),
    subtotal: api.subtotal,
    discount: api.discount ?? undefined,
    tax: api.tax,
    total: api.total,
    status: api.status,
    paymentStatus: api.payment_status,
    paymentMethod: api.payment_method ?? undefined,
    createdAt: api.created_at,
    updatedAt: api.updated_at,
    estimatedReadyAt: api.estimated_ready_at ?? undefined,
    rewardPointsEarned: api.reward_points_earned ?? undefined,
    reviewed: api.reviewed,
  };
}

/** "rord-" (real order) vs the mock array's "ord-" — lets getOrderById,
 * markOrderPayment and subscribeToOrder below serve both a real customer's
 * orders and the still-mock guest/table orders through the same shared
 * pages (payment, confirmation, tracking) without those pages needing to
 * know which backend an id came from. */
function isRealOrderId(id: string): boolean {
  return id.startsWith("rord-");
}

/** The authenticated customer's real order history. */
export async function getMyOrders(): Promise<Order[]> {
  const list = await apiGetAuthed<ApiOrder[]>("/api/orders");
  return list.map(toOrder);
}

export async function getOrderById(id: string): Promise<Order | undefined> {
  if (isRealOrderId(id)) {
    try {
      return toOrder(await apiGetAuthed<ApiOrder>(`/api/orders/${id}`));
    } catch {
      return undefined;
    }
  }
  return simulateLatency(orders.find((o) => o.id === id));
}

export async function markOrderPayment(orderId: string, paymentStatus: Order["paymentStatus"], method: Order["paymentMethod"]): Promise<Order> {
  if (isRealOrderId(orderId)) {
    return toOrder(await apiPatchAuthed<ApiOrder>(`/api/orders/${orderId}/payment`, { payment_status: paymentStatus, payment_method: method }));
  }
  const order = orders.find((o) => o.id === orderId);
  if (!order) throw new Error("Order not found");
  order.paymentStatus = paymentStatus;
  order.paymentMethod = method;
  order.updatedAt = new Date().toISOString();
  return simulateLatency(order, { ms: 200 });
}

/** Revalidates every cart line against live catalog/stock data before any
 * total is trusted — the frontend-computed subtotal is never authoritative. */
export async function revalidateCart(items: CartItem[]): Promise<{ items: CartItem[]; issues: string[]; subtotal: number }> {
  const issues: string[] = [];
  const valid: CartItem[] = [];
  for (const item of items) {
    const dish = getDishById(item.dishId);
    if (!dish) { issues.push(`${item.dishName} is no longer on the menu and was removed.`); continue; }
    const { available, reason } = isDishActuallyAvailable(dish);
    if (!available) { issues.push(`${item.dishName} became unavailable (${reason}) and was removed.`); continue; }
    valid.push(item);
  }
  const subtotal = valid.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);
  return simulateLatency({ items: valid, issues, subtotal }, { ms: 400 });
}

export interface CreateOrderInput {
  items: CartItem[];
  tableId?: string;
  tableLabel?: string;
  customerId?: string;
  customerName: string;
  isGuest: boolean;
  discount?: Order["discount"];
  paymentMethod?: Order["paymentMethod"];
}

/** Places the order for real, persisted to the database — every line is
 * re-priced and re-validated server-side from the real catalog, never
 * trusting the cart's own numbers — whether it's an authenticated customer
 * (POST /api/orders) or a guest (QR table scan, or "continue as guest"
 * checkout — POST /api/orders/guest, no account needed). */
export async function createOrder(input: CreateOrderInput): Promise<Order> {
  const body = {
    items: input.items.map((item) => ({
      dish_id: item.dishId,
      portion_id: item.portionId,
      option_ids: item.customizations.flatMap((c) => c.optionIds),
      quantity: item.quantity,
      notes: item.notes,
    })),
    table_id: input.tableId,
    table_label: input.tableLabel,
    discount: input.discount,
    payment_method: input.paymentMethod,
  };

  if (input.customerId && getToken()) {
    return toOrder(await apiPostAuthed<ApiOrder>("/api/orders", body));
  }
  return toOrder(await apiPost<ApiOrder>("/api/orders/guest", { ...body, customer_name: input.customerName }));
}

/** staffName is only used for the mock branch's audit entry — a real
 * order's status change is attributed to whichever staff member is
 * authenticated server-side, not whatever the client happens to pass. */
export async function updateOrderStatus(orderId: string, status: OrderStatus, staffName: string): Promise<Order> {
  if (isRealOrderId(orderId)) {
    return toOrder(await apiPatchAuthedStaff<ApiOrder>(`/api/staff/orders/${orderId}/status`, { status }));
  }
  const order = orders.find((o) => o.id === orderId);
  if (!order) throw new Error("Order not found");
  order.status = status;
  order.updatedAt = new Date().toISOString();
  auditLog.unshift({ id: `aud-${Date.now()}`, orderId, action: `Status changed to ${status}`, staffName, timestamp: order.updatedAt });
  const result = await simulateLatency(order, { ms: 350 });
  listeners.get(orderId)?.forEach((cb) => cb(result));
  return result;
}

export async function cancelOrder(orderId: string, staffName: string, reason: string): Promise<Order> {
  if (isRealOrderId(orderId)) {
    return toOrder(await apiPostAuthedStaff<ApiOrder>(`/api/staff/orders/${orderId}/cancel`, { reason }));
  }
  const order = orders.find((o) => o.id === orderId);
  if (!order) throw new Error("Order not found");
  if (order.status === "COMPLETED") throw new Error("A completed order can't be cancelled.");
  order.status = "CANCELLED";
  order.paymentStatus = order.paymentStatus === "PAID" ? "REFUNDED" : order.paymentStatus;
  order.updatedAt = new Date().toISOString();
  auditLog.unshift({ id: `aud-${Date.now()}`, orderId, action: `Cancelled by ${staffName} — ${reason}`, staffName, timestamp: order.updatedAt });
  return simulateLatency(order, { ms: 400 });
}

/** Simulated live-tracking subscription (stand-in for a WebSocket feed) for
 * mock orders. Real orders now can have their status advanced server-side
 * by staff, so they get actual polling here instead — a lightweight stand-in
 * for a push feed until a WebSocket/SSE endpoint exists. */
export function subscribeToOrder(orderId: string, cb: (o: Order) => void): () => void {
  if (isRealOrderId(orderId)) {
    let lastStatus: OrderStatus | undefined;
    const poll = async () => {
      const o = await getOrderById(orderId);
      if (o && o.status !== lastStatus) {
        lastStatus = o.status;
        cb(o);
      }
    };
    const t = setInterval(poll, 6000);
    return () => clearInterval(t);
  }
  if (!listeners.has(orderId)) listeners.set(orderId, new Set());
  listeners.get(orderId)!.add(cb);
  return () => listeners.get(orderId)?.delete(cb);
}
