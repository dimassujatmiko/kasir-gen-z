import * as admin from 'firebase-admin';

// Check if the Firebase Admin app has already been initialized.
if (!admin.apps.length) {
  // If not, initialize the app.
  // Credentials will be automatically picked up from the environment
  // (e.g., GOOGLE_APPLICATION_CREDENTIALS environment variable).
  try {
    admin.initializeApp();
  } catch(e) {
    console.log('initializeApp failed, probably because it is running in the client. This is fine.')
  }
}

// Export the Auth and Firestore instances from the admin SDK for use throughout your backend.
export const adminAuth = admin.auth();
export const adminDb = admin.firestore();
