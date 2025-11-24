
import { getFirestore, FieldValue } from "firebase-admin/firestore";
import { NextRequest, NextResponse } from "next/server";
import { initializeApp, getApps, App, applicationDefault } from "firebase-admin/app";

// Initialize Firebase Admin SDK
let app: App;
if (!getApps().length) {
  app = initializeApp({
    credential: applicationDefault(),
  });
} else {
  app = getApps()[0];
}

const adminDb = getFirestore(app);

const TAX_RATE = 0.11; 
const SERVICE_RATE = 0.05;

// This function will be triggered by a client-side call after an `order_requests` doc is created.
export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        const { orderRequestId } = body;

        if (!orderRequestId) {
            return NextResponse.json({ message: "ID Permintaan Pesanan tidak ada." }, { status: 400 });
        }

        const orderRequestRef = adminDb.collection("order_requests").doc(orderRequestId);
        const orderRequestSnap = await orderRequestRef.get();

        if (!orderRequestSnap.exists) {
            return NextResponse.json({ message: "Permintaan pesanan tidak ditemukan." }, { status: 404 });
        }

        const orderRequestData = orderRequestSnap.data()!;
        
        // --- SERVER-SIDE PRICE VALIDATION ---
        let validatedSubtotal = 0;
        const validatedItems = [];

        for (const item of orderRequestData.items) {
            const menuItemRef = adminDb.collection('menuItems').doc(item.menuItemId);
            const menuItemSnap = await menuItemRef.get();

            if (!menuItemSnap.exists()) {
                throw new Error(`Item menu dengan ID ${item.menuItemId} tidak ditemukan.`);
            }

            const menuItemData = menuItemSnap.data()!;
            
            // Use the price from the database, not from the client request
            const authoritativePrice = menuItemData.price;
            validatedSubtotal += authoritativePrice * item.quantity;
            
            validatedItems.push({
                ...item,
                price: authoritativePrice, // Ensure the correct price is stored
                name: menuItemData.name, // Also use the authoritative name
            });
        }
        
        const validatedTax = validatedSubtotal * TAX_RATE;
        const validatedServiceCharge = validatedSubtotal * SERVICE_RATE;
        const validatedTotal = validatedSubtotal + validatedTax + validatedServiceCharge;
        // --- END SERVER-SIDE PRICE VALIDATION ---


        // Use a batched write for atomicity
        const batch = adminDb.batch();

        // 1. Create the official Order document with validated data
        const newOrderRef = adminDb.collection("orders").doc(); // Auto-generate ID
        batch.set(newOrderRef, {
            ...orderRequestData,
            items: validatedItems, // Use the validated items array
            subtotal: validatedSubtotal,
            tax: validatedTax,
            serviceCharge: validatedServiceCharge,
            total: validatedTotal,
            status: 'pending', // Initial status for kitchen
            createdAt: FieldValue.serverTimestamp(), // Use server timestamp for official record
        });

        // 2. Handle stock reduction
        const recipesRef = adminDb.collection('recipes');
        const ingredientsRef = adminDb.collection('ingredients');
        const stockMovementsRef = adminDb.collection('stockMovements');

        for (const item of validatedItems) {
            const menuItemRef = adminDb.collection('menuItems').doc(item.menuItemId);
            const menuItemSnap = await menuItemRef.get();
            const menuItemData = menuItemSnap.data();

            if (menuItemData && menuItemData.recipeId) {
                const recipeSnap = await recipesRef.doc(menuItemData.recipeId).get();
                const recipeData = recipeSnap.data();
                
                if (recipeData) {
                    for (const recipeIngredient of recipeData.ingredients) {
                        const ingredientRef = ingredientsRef.doc(recipeIngredient.ingredientId);
                        
                        // Decrement stock
                        batch.update(ingredientRef, {
                            stock: FieldValue.increment(-recipeIngredient.quantity * item.quantity)
                        });

                        // Create stock movement record
                        const movementRef = stockMovementsRef.doc();
                        batch.set(movementRef, {
                            ingredientId: recipeIngredient.ingredientId,
                            orderId: newOrderRef.id,
                            type: 'sale',
                            quantity: -recipeIngredient.quantity * item.quantity,
                            userId: orderRequestData.user_id,
                            branch_id: orderRequestData.branch_id,
                            tenant_id: orderRequestData.tenant_id,
                            createdAt: FieldValue.serverTimestamp(),
                        });
                    }
                }
            }
        }
        
        // 3. Delete the original order request
        batch.delete(orderRequestRef);

        // Commit all operations
        await batch.commit();

        return NextResponse.json({ success: true, orderId: newOrderRef.id, message: "Pesanan berhasil diproses." });

    } catch (error: any) {
        console.error("Error processing order:", error);
        return NextResponse.json({ message: error.message || "Terjadi kesalahan yang tidak diketahui." }, { status: 500 });
    }
}
