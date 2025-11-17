# **App Name**: MultyTenant

## Core Features:

- Multi-Tenant Firestore Structure: Organize Firestore data with separate collections for each tenant (coffeeshop). Top-level collections: `tenants`, `branches`, `users`, `menus`, `orders`, `orderItems`. Each document will contain tenant_id and branch_id where appropriate, to associate the data with tenant and the respective branch
- Data Access Rules: Firestore security rules enforce that users can only access data associated with their tenant and branch. Access is controlled based on the user's tenant_id and branch_id. Only authorized user roles will be granted the privilege of creating or editing specific menu items.
- User Authentication: Firebase Authentication manages user sign-in, ensuring only authenticated users can access the application.
- User Role Management: Assign roles (owner, admin, kasir, barista, waiter) to users to control their access within the tenant and branch. Enforces different views and actions based on the assigned role.
- Order Management: Allow users (e.g., kasir, waiter) to create and manage orders. The app automatically associates orders with the correct tenant, branch, and user.
- Menu Management: Enable owners/admins to manage the menu, including adding, editing, and removing items. Enforce that only owners and admins of a tenant can modify the menu items.

## Style Guidelines:

- Primary color: #45B39D to represent freshness and a modern look.
- Background color: Light beige (#F5F5DC) to provide a neutral and clean backdrop.
- Accent color: Creamy yellow (#FAF0E6) for highlights and calls to action.
- Body: 'PT Sans', a clean sans-serif font.
- Headlines: 'Playfair', an elegant, fashionable, serif font.
- Use consistent and themed icons for menu categories and order statuses. Icons should be simple and easily recognizable.
- Implement a responsive layout to ensure compatibility across different devices (desktops, tablets, and mobile phones).