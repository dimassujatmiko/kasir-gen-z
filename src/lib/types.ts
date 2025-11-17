export type UserRole = 'owner' | 'admin' | 'kasir' | 'barista' | 'waiter';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  tenant_id: string;
  branch_id: string;
  avatarUrl: string;
}

export interface MenuItem {
  id: string;
  tenant_id: string;
  name: string;
  description: string;
  price: number;
  category: 'Coffee' | 'Pastry' | 'Food';
  imageUrl: string;
  imageHint: string;
}

export type OrderStatus = 'pending' | 'in-progress' | 'completed' | 'cancelled';

export interface Order {
  id: string;
  tenant_id: string;
  branch_id: string;
  user_id: string;
  customerName: string;
  status: OrderStatus;
  total: number;
  createdAt: Date;
  items: OrderItem[];
}

export interface OrderItem {
  id: string;
  menuItemId: string;
  quantity: number;
  price: number;
}
