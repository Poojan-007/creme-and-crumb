// Shared domain types. Mirrors the shape the real FastAPI/LangGraph backend
// is expected to return — the service layer (src/services) is the only place
// that should change when mock data is swapped for live endpoints.

export type Cuisine = "Indian" | "Italian" | "Continental" | "Street Food" | "Bakery" | "Beverages";
export type Taste = "Spicy" | "Cheesy" | "Crunchy" | "Sweet" | "Light" | "Tangy" | "Savory";
export type DietaryLabel = "Vegetarian" | "Vegan" | "Egg" | "Contains Nuts" | "Gluten-Free";

export interface NutritionInfo {
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  /** "estimated" = derived from ingredient/portion data, not lab-verified */
  source: "estimated" | "verified";
}

export interface PortionOption {
  id: string;
  label: string; // "Regular" | "Half" | "Large" ...
  priceDelta: number; // added to basePrice
  isDefault?: boolean;
}

export interface AddOnOption {
  id: string;
  label: string;
  price: number;
  available: boolean;
  unavailableReason?: string; // e.g. "Out of stock"
  // How much choosing this shifts the dish's nutrition (0 for options that
  // don't meaningfully change it, e.g. spice level or crust style).
  caloriesDelta?: number;
  proteinDeltaG?: number;
  carbsDeltaG?: number;
  fatDeltaG?: number;
}

export interface CustomizationGroup {
  id: string;
  name: string; // "Spice Level" | "Extra Cheese" | "Toppings"
  required: boolean;
  multiSelect: boolean;
  options: AddOnOption[];
}

export interface Dish {
  id: string;
  name: string;
  description: string;
  image: string; // emoji fallback, used where no photo is set or at very small sizes
  photo?: string; // real photography — preferred wherever appetite appeal/identification matters
  basePrice: number;
  cuisine: Cuisine;
  tastes: Taste[];
  dietary: DietaryLabel[];
  allergens: string[];
  portions: PortionOption[];
  customizations: CustomizationGroup[];
  nutrition?: NutritionInfo;
  available: boolean;
  unavailableReason?: string;
  requiredIngredientIds: string[];
  rating?: number;
  ratingCount?: number;
  tags?: string[]; // "Bestseller" | "Chef's Pick"
}

export interface CartCustomization {
  groupId: string;
  groupName: string;
  optionIds: string[];
  optionLabels: string[];
  priceDelta: number;
}

export interface CartItem {
  lineId: string;
  dishId: string;
  dishName: string;
  image: string;
  portionId: string;
  portionLabel: string;
  quantity: number;
  unitPrice: number; // base + portion + customizations
  customizations: CartCustomization[];
  notes?: string;
}

export type OrderStatus = "NEW" | "PREPARING" | "READY" | "COMPLETED" | "CANCELLED";
export type PaymentStatus = "UNPAID" | "PENDING" | "PAID" | "FAILED" | "REFUNDED";
export type PaymentMethod = "UPI" | "CARD" | "CASH";

export interface OrderDiscount {
  code: string;
  label: string;
  amount: number;
}

export interface Order {
  id: string;
  orderNumber: string;
  tableId?: string;
  tableLabel?: string;
  customerId?: string;
  customerName: string;
  isGuest: boolean;
  items: CartItem[];
  subtotal: number;
  discount?: OrderDiscount;
  tax: number;
  total: number;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  paymentMethod?: PaymentMethod;
  createdAt: string;
  updatedAt: string;
  estimatedReadyAt?: string;
  rewardPointsEarned?: number;
  reviewed?: boolean;
}

export interface TableRecord {
  id: string;
  label: string; // "Table 7"
  branch: string;
  seats: number;
  status: "AVAILABLE" | "OCCUPIED" | "DISABLED";
  qrEnabled: boolean;
  qrToken: string;
  activeOrderId?: string;
}

export interface Customer {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  joinedAt: string;
  totalOrders: number;
  totalSpend: number;
  rewardPoints: number;
  dietaryPreferences?: DietaryLabel[];
  segment?: "New" | "Regular" | "VIP" | "At Risk";
}

export type StaffRole = "Receptionist" | "Kitchen" | "Admin" | "Owner";

export interface StaffUser {
  id: string;
  name: string;
  email: string;
  role: StaffRole;
  active: boolean;
  lastLogin?: string;
}

export interface Ingredient {
  id: string;
  name: string;
  unit: string; // "kg" | "L" | "pcs"
  available: number;
  reserved: number;
  reorderThreshold: number;
  supplier?: string;
}

export type StockMovementType = "RESTOCK" | "CONSUMPTION" | "WASTAGE" | "ADJUSTMENT" | "RESERVATION" | "RELEASE";

export interface StockMovement {
  id: string;
  ingredientId: string;
  ingredientName: string;
  type: StockMovementType;
  quantity: number;
  reason?: string;
  staffName: string;
  timestamp: string;
}

export interface Offer {
  id: string;
  code: string;
  label: string;
  description: string;
  discountType: "PERCENT" | "FLAT";
  discountValue: number;
  minOrderValue: number;
  eligibleDishIds?: string[];
  validFrom: string;
  validTo: string;
  usageLimit?: number;
  usedCount: number;
  status: "DRAFT" | "SCHEDULED" | "ACTIVE" | "EXPIRED";
}

export interface RewardRule {
  id: string;
  name: string;
  pointsPerCurrency: number; // e.g. 1 point per ₹10
  minOrderValue: number;
  active: boolean;
}

export interface RewardRedemption {
  id: string;
  customerId: string;
  customerName: string;
  points: number;
  rewardLabel: string;
  redeemedAt: string;
}

export interface Review {
  id: string;
  orderId: string;
  customerName: string;
  rating: number; // 1-5
  comment?: string;
  dishNames: string[];
  createdAt: string;
  moderationStatus: "VISIBLE" | "HIDDEN";
}

export interface ConversationMessage {
  id: string;
  role: "ai" | "user";
  text?: string;
  kind: "text" | "budget-prompt" | "taste-prompt" | "cuisine-prompt" | "dish-recommendations" | "no-match" | "system-note";
  quickReplies?: string[];
  dishIds?: string[];
  timestamp: string;
}

export interface ConversationState {
  budget?: number;
  tastes: Taste[];
  cuisine?: Cuisine;
  /** Customer explicitly asked to be surprised — recommend without a taste/cuisine filter rather than asking for a mood. */
  wantsSurprise?: boolean;
  stage: "greeting" | "budget" | "preferences" | "cuisine" | "recommendations" | "done";
  /** Dish ids from the most recent recommendation — lets "show me more options" exclude them instead of repeating the same dishes. */
  lastDishIds?: string[];
}

export interface CafeInfo {
  name: string;
  tagline: string;
  address: string;
  hours: string;
  phone: string;
  minEligibleBudget: number; // ₹40 — minimum budget the AI will accept to search for dishes
  currency: string;
  taxPercent: number;
}

export interface Branch {
  id: string;
  name: string;
}

export interface AnalyticsInsight {
  id: string;
  label: string;
  kind: "measured" | "calculated" | "ai-hypothesis";
  detail: string;
}
