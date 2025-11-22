import type { User, MenuItem, Order, OrderStatus, MenuCategory, Table, Supplier, Ingredient, Recipe, IngredientCategory, StockMovement } from './types';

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

export const mockIngredientCategories: IngredientCategory[] = [
  { id: 'ing-cat-1', name: 'Coffee Beans' },
  { id: 'ing-cat-2', name: 'Milk' },
  { id: 'ing-cat-3', name: 'Syrup' },
  { id: 'ing-cat-4', name: 'Pastry Ingredient' },
  { id: 'ing-cat-5', name: 'Food Ingredient' },
  { id: 'ing-cat-6', name: 'Cup' },
];

export const mockTables: Table[] = [
  { id: 'table-1', name: 'Table 1', capacity: 4 },
  { id: 'table-2', name: 'Table 2', capacity: 2 },
  { id: 'table-3', name: 'Table 3', capacity: 4 },
  { id: 'table-4', name: 'Table 4', capacity: 2 },
  { id: 'table-5', name: 'Counter 1', capacity: 1 },
  { id: 'table-6', name: 'Counter 2', capacity: 1 },
];

export const mockSuppliers: Supplier[] = [
  { id: 'sup-1', name: 'Kopi Jaya', contactPerson: 'Budi', phone: '081234567890' },
  { id: 'sup-2', name: 'Susu Segar', contactPerson: 'Siti', phone: '081298765432' },
  { id: 'sup-3', name: 'Fresh Bakery', contactPerson: 'Joko', phone: '081211223344' },
];

export const mockIngredients: Ingredient[] = [
  { id: 'ing-1', name: 'Biji Kopi Arabika', category: 'Coffee Beans', stock: 10000, usage_unit: 'gram', purchase_unit: 'kg', conversion_factor: 1000, supplierId: 'sup-1', min_stock_alert: 2000, cost_per_unit: 250, last_purchase_price: 250000 },
  { id: 'ing-2', name: 'Susu UHT Full Cream', category: 'Milk', stock: 5000, usage_unit: 'ml', purchase_unit: 'dus', conversion_factor: 12000, supplierId: 'sup-2', min_stock_alert: 1000, cost_per_unit: 20, last_purchase_price: 240000 },
  { id: 'ing-3', name: 'Sirup Karamel', category: 'Syrup', stock: 2000, usage_unit: 'ml', supplierId: 'sup-1', min_stock_alert: 500, cost_per_unit: 50, last_purchase_price: 100000 },
  { id: 'ing-4', name: 'Tepung Croissant', category: 'Pastry Ingredient', stock: 15, usage_unit: 'kg', supplierId: 'sup-3', min_stock_alert: 3, cost_per_unit: 30000, last_purchase_price: 30000 },
  { id: 'ing-5', name: 'Roti Gandum', category: 'Food Ingredient', stock: 50, usage_unit: 'pcs', supplierId: 'sup-3', min_stock_alert: 10, cost_per_unit: 2000, last_purchase_price: 100000 },
  { id: 'ing-6', name: 'Alpukat', category: 'Food Ingredient', stock: 30, usage_unit: 'pcs', supplierId: 'sup-3', min_stock_alert: 5, cost_per_unit: 7000, last_purchase_price: 210000 },
  { id: 'ing-7', name: 'Cup 12oz', category: 'Cup', stock: 500, usage_unit: 'pcs', supplierId: 'sup-1', min_stock_alert: 100, cost_per_unit: 500, last_purchase_price: 250000 },
];

export const mockRecipes: Recipe[] = [
    { 
        id: 'recipe-1', 
        name: 'Single Espresso Shot', 
        ingredients: [
            { ingredientId: 'ing-1', quantity: 18 },
            { ingredientId: 'ing-7', quantity: 1 },
        ]
    },
    { 
        id: 'recipe-2', 
        name: 'Latte Standard', 
        ingredients: [
            { ingredientId: 'ing-1', quantity: 18 },
            { ingredientId: 'ing-2', quantity: 150 },
            { ingredientId: 'ing-7', quantity: 1 },
        ]
    },
    {
        id: 'recipe-3',
        name: 'Cappuccino Standard',
        ingredients: [
            { ingredientId: 'ing-1', quantity: 18 },
            { ingredientId: 'ing-2', quantity: 120 },
            { ingredientId: 'ing-7', quantity: 1 },
        ]
    },
    {
        id: 'recipe-4',
        name: 'Croissant Standard',
        ingredients: [
            { ingredientId: 'ing-4', quantity: 0.1 },
        ]
    },
    {
        id: 'recipe-5',
        name: 'Avocado Toast Standard',
        ingredients: [
            { ingredientId: 'ing-5', quantity: 2 },
            { ingredientId: 'ing-6', quantity: 1 },
        ]
    },
     {
        id: 'recipe-6',
        name: 'Iced Coffee Standard',
        ingredients: [
            { ingredientId: 'ing-1', quantity: 20 },
            { ingredientId: 'ing-7', quantity: 1 },
        ]
    }
];


export const mockMenuItems: MenuItem[] = [
  { 
    id: 'menu-1', 
    tenant_id: 'tenant-1', 
    name: 'Espresso', 
    description: 'A strong shot of espresso.', 
    price: 25000, 
    category: 'Coffee', 
    imageUrl: 'https://picsum.photos/seed/espresso/400/400', 
    imageHint: 'espresso shot',
    recipeId: 'recipe-1'
  },
  { 
    id: 'menu-2', 
    tenant_id: 'tenant-1', 
    name: 'Latte', 
    description: 'Creamy latte with beautiful art.', 
    price: 40000, 
    category: 'Coffee', 
    imageUrl: 'https://picsum.photos/seed/latte/400/400', 
    imageHint: 'latte art',
    recipeId: 'recipe-2'
  },
  { 
    id: 'menu-3', 
    tenant_id: 'tenant-1', 
    name: 'Cappuccino', 
    description: 'Classic cappuccino with a foamy top.', 
    price: 37500, 
    category: 'Coffee', 
    imageUrl: 'https://picsum.photos/seed/cappuccino/400/400', 
    imageHint: 'cappuccino coffee',
    recipeId: 'recipe-3'
  },
  { 
    id: 'menu-4', 
    tenant_id: 'tenant-1', 
    name: 'Croissant', 
    description: 'Buttery and flaky croissant.', 
    price: 30000, 
    category: 'Pastry', 
    imageUrl: 'https://picsum.photos/seed/croissant/400/400', 
    imageHint: 'fresh croissant',
    recipeId: 'recipe-4'
  },
  { 
    id: 'menu-5', 
    tenant_id: 'tenant-1', 
    name: 'Avocado Toast', 
    description: 'Healthy and delicious avocado toast.', 
    price: 85000, 
    category: 'Food', 
    imageUrl: 'https://picsum.photos/seed/avocadotoast/400/400', 
    imageHint: 'avocado toast',
    recipeId: 'recipe-5'
  },
  { 
    id: 'menu-6', 
    tenant_id: 'tenant-1', 
    name: 'Iced Coffee', 
    description: 'Refreshing cold brew iced coffee.', 
    price: 35000, 
    category: 'Coffee', 
    imageUrl: 'https://picsum.photos/seed/icedcoffee/400/400', 
    imageHint: 'iced coffee',
    recipeId: 'recipe-6'
  },
];


export const mockOrders: Order[] = [
    {
        id: 'order-1', tenant_id: 'tenant-1', branch_id: 'branch-1', user_id: 'user-3',
        customerName: 'Alex Doe', status: 'completed', total: 70000,
        createdAt: new Date(Date.now() - 1 * 60 * 60 * 1000),
        items: [
            { id: 'oi-1-1', menuItemId: 'menu-2', quantity: 1, price: 40000 },
            { id: 'oi-1-2', menuItemId: 'menu-4', quantity: 1, price: 30000 },
        ],
        tableId: 'table-1',
    },
    {
        id: 'order-2', tenant_id: 'tenant-1', branch_id: 'branch-1', user_id: 'user-5',
        customerName: 'Brenda Smith', status: 'in-progress', total: 37500,
        createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000),
        items: [{ id: 'oi-2-1', menuItemId: 'menu-3', quantity: 1, price: 37500 }],
        tableId: 'table-2',
    },
    {
        id: 'order-3', tenant_id: 'tenant-1', branch_id: 'branch-1', user_id: 'user-3',
        customerName: 'Chris Garcia', status: 'pending', total: 85000,
        createdAt: new Date(Date.now() - 3 * 60 * 60 * 1000),
        items: [{ id: 'oi-3-1', menuItemId: 'menu-5', quantity: 1, price: 85000 }],
        tableId: 'table-3',
    },
    {
        id: 'order-4', tenant_id: 'tenant-1', branch_id: 'branch-1', user_id: 'user-5',
        customerName: 'Diana Miller', status: 'completed', total: 35000,
        createdAt: new Date(Date.now() - 25 * 60 * 60 * 1000),
        items: [{ id: 'oi-4-1', menuItemId: 'menu-6', quantity: 1, price: 35000 }],
        tableId: 'table-4',
    },
    {
        id: 'order-5', tenant_id: 'tenant-1', branch_id: 'branch-1', user_id: 'user-3',
        customerName: 'Ethan Jones', status: 'cancelled', total: 65000,
        createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
        items: [
            { id: 'oi-5-1', menuItemId: 'menu-1', quantity: 1, price: 25000 },
            { id: 'oi-5-2', menuItemId: 'menu-2', quantity: 1, price: 40000 },
        ],
    },
    {
        id: 'order-6', tenant_id: 'tenant-1', branch_id: 'branch-1', user_id: 'user-5',
        customerName: 'Alex Doe', status: 'completed', total: 60000,
        createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
        items: [{ id: 'oi-6-1', menuItemId: 'menu-4', quantity: 2, price: 30000 }],
    },
    {
        id: 'order-7', tenant_id: 'tenant-1', branch_id: 'branch-1', user_id: 'user-3',
        customerName: 'Fiona Green', status: 'in-progress', total: 62500,
        createdAt: new Date(),
        items: [
            { id: 'oi-7-1', menuItemId: 'menu-1', quantity: 1, price: 25000 },
            { id: 'oi-7-2', menuItemId: 'menu-3', quantity: 1, price: 37500 },
        ],
        tableId: 'table-5',
    },
];


export const mockStockMovements: StockMovement[] = [
    { id: 'sm-1', ingredientId: 'ing-1', userId: 'user-2', type: 'stock-in', quantity: 5000, createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000), notes: 'Penerimaan dari Kopi Jaya' },
    { id: 'sm-2', ingredientId: 'ing-2', userId: 'user-2', type: 'stock-in', quantity: 12000, createdAt: new Date(Date.now() - 3 * 60 * 60 * 1000), notes: 'Penerimaan dari Susu Segar' },
    { id: 'sm-3', ingredientId: 'ing-1', userId: 'user-4', type: 'sale', quantity: -18, createdAt: new Date(Date.now() - 1 * 60 * 60 * 1000), orderId: 'order-1' },
    { id: 'sm-4', ingredientId: 'ing-2', userId: 'user-4', type: 'sale', quantity: -150, createdAt: new Date(Date.now() - 1 * 60 * 60 * 1000), orderId: 'order-1' },
    { id: 'sm-5', ingredientId: 'ing-3', userId: 'user-2', type: 'adjustment', quantity: -50, createdAt: new Date(Date.now() - 26 * 60 * 60 * 1000), notes: 'Salah hitung stok awal' },
    { id: 'sm-6', ingredientId: 'ing-4', userId: 'user-2', type: 'spoilage', quantity: -1, createdAt: new Date(Date.now() - 48 * 60 * 60 * 1000), notes: 'Rusak saat pengiriman' },
    { id: 'sm-7', ingredientId: 'ing-1', userId: 'user-4', type: 'sale', quantity: -36, createdAt: new Date(Date.now() - 30 * 60 * 1000), orderId: 'order-7' },
];
