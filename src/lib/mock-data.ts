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
  { id: 'menu-1', tenant_id: 'tenant-1', name: 'Espresso', description: 'A strong shot of espresso.', price: 25000, category: 'Coffee', imageUrl: 'https://picsum.photos/seed/espresso/400/400', imageHint: 'espresso shot' },
  { id: 'menu-2', tenant_id: 'tenant-1', name: 'Latte', description: 'Creamy latte with beautiful art.', price: 40000, category: 'Coffee', imageUrl: 'https://picsum.photos/seed/latte/400/400', imageHint: 'latte art' },
  { id: 'menu-3', tenant_id: 'tenant-1', name: 'Cappuccino', description: 'Classic cappuccino with a foamy top.', price: 37500, category: 'Coffee', imageUrl: 'https://picsum.photos/seed/cappuccino/400/400', imageHint: 'cappuccino coffee' },
  { id: 'menu-4', tenant_id: 'tenant-1', name: 'Croissant', description: 'Buttery and flaky croissant.', price: 30000, category: 'Pastry', imageUrl: 'https://picsum.photos/seed/croissant/400/400', imageHint: 'fresh croissant' },
  { id: 'menu-5', tenant_id: 'tenant-1', name: 'Avocado Toast', description: 'Healthy and delicious avocado toast.', price: 85000, category: 'Food', imageUrl: 'https://picsum.photos/seed/avocadotoast/400/400', imageHint: 'avocado toast' },
  { id: 'menu-6', tenant_id: 'tenant-1', name: 'Iced Coffee', description: 'Refreshing cold brew iced coffee.', price: 35000, category: 'Coffee', imageUrl: 'https://picsum.photos/seed/icedcoffee/400/400', imageHint: 'iced coffee' },
];

const generateOrderItems = (count: number) => {
    const items = [];
    let total = 0;
    for (let i = 0; i < count; i++) {
        const menuItem = mockMenuItems[Math.floor(Math.random() * mockMenuItems.length)];
        const quantity = Math.floor(Math.random() * 2) + 1;
        items.push({
            id: `oi-${Date.now()}-${i}`,
            menuItemId: menuItem.id,
            quantity,
            price: menuItem.price,
        });
        total += menuItem.price * quantity;
    }
    return {items, total};
}

const generateOrder = (id: string, status: OrderStatus, createdAt: Date, tableId?: string) => {
    const { items, total } = generateOrderItems(Math.floor(Math.random() * 3) + 1);
    const customer = mockUsers[Math.floor(Math.random() * mockUsers.length)];
    return {
        id,
        tenant_id: 'tenant-1',
        branch_id: 'branch-1',
        user_id: customer.id,
        customerName: customer.name,
        status,
        total,
        createdAt,
        items,
        tableId,
    };
}


export const mockOrders: Order[] = [
    generateOrder('order-1', 'completed', new Date(Date.now() - 1 * 60 * 60 * 1000), 'table-1'),
    generateOrder('order-2', 'in-progress', new Date(Date.now() - 2 * 60 * 60 * 1000), 'table-2'),
    generateOrder('order-3', 'pending', new Date(Date.now() - 3 * 60 * 60 * 1000), 'table-3'),
    generateOrder('order-4', 'completed', new Date(Date.now() - 25 * 60 * 60 * 1000), 'table-4'),
    generateOrder('order-5', 'cancelled', new Date(Date.now() - 2 * 24 * 60 * 60 * 1000)),
    generateOrder('order-6', 'completed', new Date(Date.now() - 3 * 24 * 60 * 60 * 1000)),
    generateOrder('order-7', 'in-progress', new Date(), 'table-5'),
];
