"use server";

import { initializeApp, getApps, App } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";

let adminApp: App;

// Inisialisasi Firebase Admin SDK.
// Di lingkungan Google Cloud (seperti Firebase Studio), `initializeApp()` tanpa argumen
// akan secara otomatis menggunakan Application Default Credentials.
if (!getApps().length) {
    adminApp = initializeApp();
} else {
    adminApp = getApps()[0];
}

export const adminAuth = getAuth(adminApp);
export const adminDb = getFirestore(adminApp);
