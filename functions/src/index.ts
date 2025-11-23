
import * as functions from "firebase-functions";
import * as admin from "firebase-admin";

admin.initializeApp();

export const inviteUser = functions.https.onCall(async (data, context) => {
  // Check if the caller is an owner or admin.
  const callerUid = context.auth?.uid;
  if (!callerUid) {
    throw new functions.https.HttpsError("unauthenticated", "The function must be called while authenticated.");
  }

  const callerDoc = await admin.firestore().collection("users").doc(callerUid).get();
  const callerData = callerDoc.data();

  if (!callerData || !["owner", "admin"].includes(callerData.role)) {
    throw new functions.https.HttpsError("permission-denied", "You must be an owner or admin to invite users.");
  }
  
  if (callerData.tenant_id !== data.tenantId) {
      throw new functions.https.HttpsError("permission-denied", "You can only invite users to your own tenant.");
  }

  const { email, role, branchIds, tenantId } = data;
  
  if (!email || !role || !branchIds || !tenantId) {
      throw new functions.https.HttpsError("invalid-argument", "The function must be called with email, role, branchIds, and tenantId arguments.");
  }

  try {
    // Create user in Firebase Authentication
    const userRecord = await admin.auth().createUser({
      email: email,
      emailVerified: false,
      // You can set a temporary password or let the user set it via a link
    });

    // Create user profile in Firestore
    await admin.firestore().collection("users").doc(userRecord.uid).set({
      name: email.split('@')[0], // Default name
      email: email,
      role: role,
      tenant_id: tenantId,
      branch_ids: branchIds,
      avatarUrl: `https://picsum.photos/seed/${email}/100/100`,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
    });
    
    // Optional: Send a custom welcome email with a link to set password, etc.
    // For simplicity, we rely on Firebase's default email verification.

    return { result: `User ${email} created with role ${role}.` };
  } catch (error: any) {
    throw new functions.https.HttpsError("internal", error.message);
  }
});
