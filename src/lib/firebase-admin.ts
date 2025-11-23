import "server-only";
import { initializeApp, getApps, App, cert } from "firebase-admin/app";
import { ServiceAccount } from "firebase-admin";

const adminApp: App = (() => {
    if (getApps().length > 0) {
        return getApps()[0];
    }

    // This is the recommended way for this environment.
    // It relies on Application Default Credentials.
    try {
        return initializeApp();
    } catch (e) {
        console.error("Firebase Admin SDK initialization failed.", e);
        // Provide a fallback for local dev if ADC isn't set up,
        // though it might not work in all environments.
        const serviceAccount = process.env.FIREBASE_SERVICE_ACCOUNT_KEY
            ? (JSON.parse(
                process.env.FIREBASE_SERVICE_ACCOUNT_KEY
              ) as ServiceAccount)
            : undefined;

        if (serviceAccount) {
            return initializeApp({
                credential: cert(serviceAccount),
                projectId: "studio-4504437334-70b89",
            });
        }
        // If we're here, initialization is not possible.
        // The error will be caught and thrown in API routes.
        throw new Error("Could not initialize Firebase Admin SDK. Credentials not found.");
    }
})();


export { adminApp };
