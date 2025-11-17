import type { User, MenuItem, Order, OrderStatus, MenuCategory, Table } from './types';

export const mockUsers: User[] = [
  { id: 'user-1', name: 'Alex Doe', email: 'owner@coffeeshop.com', role: 'owner', tenant_id: 'tenant-1', branch_id: 'branch-1', avatarUrl: 'https://picsum.photos/seed/avatar1/100/100' },
  { id: 'user-2', name: 'Brenda Smith', email: 'admin@coffeeshop.com', role: 'admin', tenant_id: 'tenant-1', branch_id: 'branch-1', avatarUrl: 'https://picsum.photos/seed/avatar2/100/100' },
  { id: 'user-3', name: 'Chris Garcia', email: 'kasir@coffeeshop.com', role: 'kasir', tenant_id: 'tenant-1', branch_id: 'branch-1', avatarUrl: 'https://picsum.photos/seed/avatar3/100/100' },
  { id: 'user-4', name: 'Diana Miller', email: 'barista@coffeeshop.com', role: 'barista', tenant_id: 'tenant-1', branch_id: 'branch-1', avatarUrl: 'https://picsum.photos/seed/avatar4/100/100' },
  { id: 'user-5', name: 'Ethan Jones', email: 'waiter@coffeeshop.com', role: 'waiter', tenant_id: 'tenant-1', branch_id: 'branch-1', avatarUrl: 'https://picsum.photos/seed/avatar5/100/100' },
];

export const mockMenuCategories: MenuCategory[] = [
  { id: 'cat-1', name: 'Coffee' },
  { id: 'cat-2', name: 'Pastry' },
  { id: 'cat-3', name: 'Food' },
];

export const mockTables: Table[] = [
  { id: 'table-1', name: 'Table 1', capacity: 4 },
  { id: 'table-2', name: 'Table 2', capacity: 2 },
  { id: 'table-3', name: 'Table 3', capacity: 4 },
  { id: 'table-4', name: 'Table 4', capacity: 2 },
  { id: 'table-5', name: 'Counter 1', capacity: 1 },
  { id: 'table-6', name: 'Counter 2', capacity: 1 },
];


export const mockMenuItems: MenuItem[] = [
  { id: 'menu-1', tenant_id: 'tenant-1', name: 'Espresso', description: 'A strong shot of espresso.', price: 2.50, category: 'Coffee', imageUrl: 'https://picsum.photos/seed/espresso/400/400', imageHint: 'espresso shot' },
  { id: 'menu-2', tenant_id: 'tenant-1', name: 'Latte', description: 'Creamy latte with beautiful art.', price: 4.00, category: 'Coffee', imageUrl: 'https://picsum.photos/seed/latte/400/400', imageHint: 'latte art' },
  { id: 'menu-3', tenant_id: 'tenant-1', name: 'Cappuccino', description: 'Classic cappuccino with a foamy top.', price: 3.75, category: 'Coffee', imageUrl: 'https://picsum.photos/seed/cappuccino/400/400', imageHint: 'cappuccino coffee' },
  { id: 'menu-4', tenant_id: 'tenant-1', name: 'Croissant', description: 'Buttery and flaky croissant.', price: 3.00, category: 'Pastry', imageUrl: 'https://picsum.photos/seed/croissant/400/400', imageHint: 'fresh croissant' },
  { id: 'menu-5', tenant_id: 'tenant-1', name: 'Avocado Toast', description: 'Healthy and delicious avocado toast.', price: 8.50, category: 'Food', imageUrl: 'https://picsum.photos/seed/avocadotoast/400/400', imageHint: 'avocado toast' },
  { id: 'menu-6', tenant_id: 'tenant-1', name: 'Iced Coffee', description: 'Refreshing cold brew iced coffee.', price: 3.50, category: 'Coffee', imageUrl: 'https://picsum.photos/seed/icedcoffee/400/400', imageHint: 'iced coffee' },
];

const generateOrderItems = (count: number) => {
    const items = [];
    for (let i = 0; i < count; i++) {
        const menuItem = mockMenuItems[Math.floor(Math.random() * mockMenuItems.length)];
        items.push({
            id: `oi-${Date.now()}-${i}`,
            menuItemId: menuItem.id,
            quantity: Math.floor(Math.random() * 2) + 1,
            price: menuItem.price,
        });
    }
    return items;
}

export const mockOrders: Order[] = [
  { id: 'order-1', tenant_id: 'tenant-1', branch_id: 'branch-1', user_id: 'user-3', customerName: 'John Doe', status: 'completed', total: 11.50, createdAt: new Date(Date.now() - 1 * 60 * 60 * 1000), items: generateOrderItems(2), tableId: 'table-1' },
  { id: 'order-2', tenant_id: 'tenant-1', branch_id: 'branch-1', user_id: 'user-5', customerName: 'Jane Smith', status: 'in-progress', total: 7.50, createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000), items: generateOrderItems(2), tableId: 'table-2' },
  { id: 'order-3', tenant_id: 'tenant-1', branch_id: 'branch-1', user_id: 'user-3', customerName: 'Peter Jones', status: 'pending', total: 4.00, createdAt: new Date(Date.now() - 3 * 60 * 60 * 1000), items: generateOrderItems(1), tableId: 'table-3' },
  { id: 'order-4', tenant_id: 'tenant-1', branch_id: 'branch-1', user_id: 'user-5', customerName: 'Mary Williams', status: 'completed', total: 15.00, createdAt: new Date(Date.now() - 25 * 60 * 60 * 1000), items: generateOrderItems(3), tableId: 'table-4' },
  { id: 'order-5', tenant_id: 'tenant-1', branch_id: 'branch-1', user_id: 'user-3', customerName: 'David Brown', status: 'cancelled', total: 8.50, createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000), items: generateOrderItems(1) },
  { id: 'order-6', tenant_id: 'tenant-1', branch_id: 'branch-1', user_id: 'user-5', customerName: 'Susan Davis', status: 'completed', total: 12.50, createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000), items: generateOrderItems(2) },
  { id: 'order-7', tenant_id: 'tenant-1', branch_id: 'branch-1', user_id: 'user-5', customerName: 'New Customer', status: 'in-progress', total: 12.50, createdAt: new Date(), items: generateOrderItems(2), tableId: 'table-5' },
];
