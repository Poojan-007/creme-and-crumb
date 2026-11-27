import { budgetDistribution, cuisinePreference, customizationDemand, insights, preparationTimes, salesTrend, topDishes } from "../mocks/analytics";
import { simulateLatency } from "../lib/utils";

export async function getSalesTrend() { return simulateLatency(salesTrend); }
export async function getTopDishes() { return simulateLatency(topDishes); }
export async function getBudgetDistribution() { return simulateLatency(budgetDistribution); }
export async function getCuisinePreference() { return simulateLatency(cuisinePreference); }
export async function getInsights() { return simulateLatency(insights); }
export async function getPreparationTimes() { return simulateLatency(preparationTimes); }
export async function getCustomizationDemand() { return simulateLatency(customizationDemand); }
