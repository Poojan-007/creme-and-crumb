// Rule-based stand-in for the owner-facing LangGraph business assistant.
// Every answer is traced to real mock data below — nothing is invented, and
// each response is explicit about whether it's a retrieved fact or an
// AI-generated interpretation, matching the real agent's intended contract.
import { topDishes, customizationDemand, salesTrend } from "../mocks/analytics";
import { ingredients } from "../mocks/ingredients";
import { orders } from "../mocks/orders";
import { simulateLatency } from "../lib/utils";

export interface AssistantAnswer {
  text: string;
  kind: "fact" | "interpretation" | "insufficient-data";
  table?: { headers: string[]; rows: string[][] };
  link?: { label: string; to: string };
}

export const suggestedQuestions = [
  "Which dishes were ordered most this week?",
  "Which ingredients are running low?",
  "Which customizations are most popular?",
  "What are the main reasons dishes become unavailable?",
  "Summarize sales trends for the selected period.",
];

export async function askBusinessAssistant(question: string): Promise<AssistantAnswer> {
  const q = question.toLowerCase();

  if (/most.*order|popular dish|top dish/.test(q)) {
    return simulateLatency({
      kind: "fact",
      text: `Here are the top dishes by order volume this week, from recorded order data:`,
      table: { headers: ["Dish", "Orders", "Revenue"], rows: topDishes.map((d) => [d.name, String(d.orders), `₹${d.revenue}`]) },
      link: { label: "View full analytics", to: "/admin/analytics" },
    });
  }

  if (/low|shortage|running low|stock/.test(q)) {
    const low = ingredients.filter((i) => i.available - i.reserved <= i.reorderThreshold);
    if (low.length === 0) return simulateLatency({ kind: "fact", text: "No ingredients are currently below their reorder threshold." });
    return simulateLatency({
      kind: "fact",
      text: `${low.length} ingredient(s) are at or below their configured reorder threshold:`,
      table: { headers: ["Ingredient", "Available", "Threshold"], rows: low.map((i) => [i.name, `${i.available} ${i.unit}`, `${i.reorderThreshold} ${i.unit}`]) },
      link: { label: "Open Inventory", to: "/admin/inventory" },
    });
  }

  if (/customization|add-?on|topping/.test(q)) {
    return simulateLatency({
      kind: "fact",
      text: "Most-requested customizations, from recorded order line items:",
      table: { headers: ["Customization", "Times Requested"], rows: customizationDemand.map((c) => [c.label, String(c.count)]) },
    });
  }

  if (/unavailable|why.*dish|reason.*unavailable/.test(q)) {
    const unavailableIngredients = ingredients.filter((i) => i.available - i.reserved <= 0);
    if (unavailableIngredients.length === 0) {
      return simulateLatency({ kind: "fact", text: "No dishes are currently unavailable due to ingredient stockouts." });
    }
    return simulateLatency({
      kind: "interpretation",
      text: `Based on current stock, dishes depending on ${unavailableIngredients.map((i) => i.name).join(", ")} are unavailable. This reflects live ingredient depletion, not a catalog setting — restocking should restore availability automatically.`,
      link: { label: "Open Inventory", to: "/admin/inventory" },
    });
  }

  if (/summar|trend|revenue|sales/.test(q)) {
    const totalRevenue = salesTrend.reduce((s, d) => s + d.revenue, 0);
    const totalOrders = salesTrend.reduce((s, d) => s + d.orders, 0);
    const best = salesTrend.reduce((a, b) => (b.revenue > a.revenue ? b : a));
    return simulateLatency({
      kind: "interpretation",
      text: `Over the selected period: ₹${totalRevenue.toLocaleString("en-IN")} in revenue across ${totalOrders} orders. ${best.date} was the strongest day at ₹${best.revenue.toLocaleString("en-IN")}. This is a calculated summary of recorded daily totals, not a forecast.`,
      link: { label: "View Analytics", to: "/admin/analytics" },
    });
  }

  if (/cancel|refund/.test(q)) {
    const cancelled = orders.filter((o) => o.status === "CANCELLED");
    return simulateLatency({
      kind: cancelled.length >= 3 ? "fact" : "insufficient-data",
      text: cancelled.length >= 3
        ? `${cancelled.length} orders were cancelled in the recorded sample.`
        : `Only ${cancelled.length} cancelled order(s) recorded — not enough data for a reliable pattern yet.`,
    });
  }

  return simulateLatency({
    kind: "insufficient-data",
    text: "I don't have enough recorded data to answer that reliably yet. Try asking about top dishes, ingredient stock, customizations, or sales trends.",
  });
}
