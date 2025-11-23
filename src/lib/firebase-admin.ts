import "server-only";
import { initializeApp, getApps, App, cert } from "firebase-admin/app";

const serviceAccount = process.env.FIREBASE_SERVICE_ACCOUNT_KEY
  ? JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_KEY)
  : null;

let adminApp: App;

export async function initFirebaseAdmin() {
  if (getApps().length > 0 && adminApp) {
    return adminApp;
  }
  
  if (!serviceAccount) {
    throw new Error("Kunci akun layanan Firebase tidak ditemukan di variabel lingkungan.");
  }

  adminApp = initializeApp({
    credential: cert(serviceAccount),
  });

  return adminApp;
}
