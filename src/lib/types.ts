

import type { User as FirebaseUser } from 'firebase/auth';

// This represents the highest-level user within a specific tenant (e.g., the coffeeshop business owner).
// They have full control over their own tenant's data, branches, and users.
// As the application developer, you are above this role, managing all tenants.
export type UserRole = 'superadmin' | 'owner' | 'admin' | 'hr' | 'kasir' | 'barista' | 'waiter';

export const roles: { value: Exclude<UserRole, 'superadmin'>; label: string }[] = [
  { value: "owner", label: "Owner" },
  { value: "admin", label: "Admin" },
  { value: "hr", label: "HR" },
  { value: "kasir", label: "Kasir" },
  { value: "barista", label: "Barista" },
  { value: "waiter", label: "Waiter" },
];

export type SubscriptionStatus = 'trial' | 'active' | 'expired';
export type UserStatus = 'invited' | 'active';

export interface Tenant {
    id: string;
    name: string;
    ownerId: string;
    status?: 'active' | 'disabled';
    menuVersion?: number;
}

// A "tenant" is a single business entity (e.g., a specific coffeeshop brand) that subscribes to your application.
export interface UserData {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role: UserRole;
  // The tenant (e.g., a specific coffeeshop brand) this user belongs to.
  tenant_id: string;
  // A user can belong to multiple branches
  branch_ids: string[];
  avatarUrl: string;
  salary?: number;
  subscriptionStatus?: SubscriptionStatus;
  trialEndsAt?: number; // Unix timestamp
  status?: UserStatus;
}


export type User = FirebaseUser & UserData;

export interface Branch {
    id: string;
    tenant_id: string;
    name: string;
    location: string;
    phone?: string;
    receipt_size?: '58mm' | '80mm';
    logoUrl?: string;
    receiptFooter?: string;
    heroImageUrl?: string;
    createdAt?: any;
}

export interface MenuCategory {
  id: string;
  name: string;
}

export interface MenuDocument {
    items: Record<string, MenuItem>;
    categories: Record<string, MenuCategory>;
}

export interface IngredientCategory {
  id: string;
  name: string;
  tenant_id: string;
}

export interface ExpenseCategory {
  id: string;
  name: string;
  tenant_id: string;
}

export interface Expense {
  id: string;
  date: Date;
  category: string;
  description: string;
  amount: number;
  tenant_id: string;
  branch_id: string;
}

export interface Table {
  id: string;
  name: string;
  capacity: number;
  branch_id: string;
  tenant_id: string;
}

export interface Supplier {
  id: string;
  name: string;
  contactPerson: string;
  phone: string;
  address?: string;
  tenant_id: string;
}

export interface InventoryDocument {
    ingredients: Record<string, Ingredient>;
    categories: Record<string, IngredientCategory>;
}

export interface Ingredient {
  id: string;
  name: string;
  category: string;
  stock: number;
  usage_unit: 'gram' | 'ml' | 'pcs' | 'liter' | 'kg';
  purchase_unit?: string;
  conversion_factor?: number;
  supplierId?: string;
  min_stock_alert: number;
  cost_per_unit?: number;
  last_purchase_price?: number;
}

export interface RecipeIngredient {
  ingredientId: string;
  quantity: number;
}

export interface Recipe {
  id: string;
  name: string;
  ingredients: RecipeIngredient[];
}

export interface RecipeDocument {
    recipes: Record<string, Recipe>;
}


export interface MenuItem {
  id: string;
  tenant_id: string;
  name: string;
  description: string;
  price: number;
  category: string; // Now a string to be more flexible
  imageUrl: string;
  imageHint: string;
  recipeId?: string;
}

export type OrderStatus = 'pending' | 'in-progress' | 'completed' | 'cancelled';
export type PaymentMethod = 'cash' | 'card' | 'qris';

export interface Order {
  id: string;
  tenant_id: string;
  branch_id: string;
  user_id: string;
  userName?: string;
  customerName: string;
  status: OrderStatus;
  subtotal: number;
  tax: number;
  serviceCharge: number;
  total: number;
  createdAt: Date;
  items: OrderItem[];
  tableId?: string; // Optional table ID
  tableName?: string;
  paymentMethod: PaymentMethod;
  cashReceived?: number;
}

export interface OrderItem {
  id?: string; // Optional because it might not exist when creating
  menuItemId: string;
  name: string;
  quantity: number;
  price: number;
}

export type StockMovementType = 'stock-in' | 'sale' | 'adjustment' | 'spoilage';

export interface StockMovement {
    id: string;
    ingredientId: string;
    userId: string;
    type: StockMovementType;
    quantity: number;
    createdAt: Date;
    notes?: string;
    orderId?: string;
    branch_id: string;
}

export interface InviteCode {
    id: string;
    label: string;
    tenant_id: string;
    role: Exclude<UserRole, 'owner' | 'superadmin'>;
    branchIds: string[];
    status: 'active' | 'inactive';
    createdAt: Date;
}

export interface MediaItem {
    id: string;
    tenantId: string;
    userId: string;
    url: string;
    storagePath: string;
    fileName: string;
    uploadedAt: any; // Firestore Timestamp
}
