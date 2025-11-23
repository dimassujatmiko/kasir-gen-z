
import type { NextApiRequest, NextApiResponse } from 'next';
import { getFirestore, doc, setDoc, serverTimestamp, collection, query, where, getDocs } from 'firebase-admin/firestore';
import { initializeApp, getApps, cert } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import type { InviteFormValues } from '@/components/invite-user-dialog';
import type { User } from '@/lib/types';

// IMPORTANT: Replace with your actual service account credentials
// You can download this from your Firebase project settings
const serviceAccount = process.env.FIREBASE_SERVICE_ACCOUNT
  ? JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)
  : undefined;

if (getApps().length === 0) {
  if (!serviceAccount) {
    // In a real production environment, you'd want to handle this more gracefully.
    // For this prototype, we'll log an error.
    console.error("Firebase Admin SDK service account credentials are not set. API routes requiring admin privileges will fail.");
  } else {
    initializeApp({
      credential: cert(serviceAccount),
    });
  }
}

const db = getFirestore();
const auth = getAuth();

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  // Check if the service account is available before proceeding
  if (!serviceAccount) {
      return res.status(500).json({ error: 'Admin SDK not configured. Cannot process invitation.' });
  }

  try {
    const { email, role, branchIds } = req.body as InviteFormValues;

    // TODO: Add server-side validation to ensure the inviting user has permission
    const idToken = req.headers.authorization?.split('Bearer ')[1];
    if (!idToken) {
        return res.status(401).json({ error: 'Unauthorized: No token provided.' });
    }
    const decodedToken = await auth.verifyIdToken(idToken);
    const invitingUserId = decodedToken.uid;
    const invitingUserDoc = await db.collection('users').doc(invitingUserId).get();
    if (!invitingUserDoc.exists || invitingUserDoc.data()?.role !== 'owner') {
        return res.status(403).json({ error: 'Forbidden: Only owners can invite users.' });
    }
    const tenantId = invitingUserDoc.data()?.tenant_id;
    if (!tenantId) {
        return res.status(500).json({ error: 'Inviting user has no tenant ID.' });
    }
    
    // Check if user with this email already exists in the tenant
    const usersRef = collection(db, 'users');
    const q = query(usersRef, where('email', '==', email), where('tenant_id', '==', tenantId));
    const existingUserSnapshot = await getDocs(q);
    if (!existingUserSnapshot.empty) {
        return res.status(409).json({ error: 'Seorang pengguna dengan email ini sudah ada di bisnis Anda.' });
    }

    // This is a placeholder for the user's name.
    // In a real flow, you might have a separate step for the user to set their name.
    const name = email.split('@')[0];

    // Create user in Firebase Auth
    const userRecord = await auth.createUser({
        email,
        emailVerified: false,
        // A temporary, secure random password. The user will reset this.
        password: Math.random().toString(36).slice(-10),
        displayName: name,
        disabled: false,
    });
    
    // Send password reset email
    const passwordResetLink = await auth.generatePasswordResetLink(email);
    // You would typically use a proper email service (e.g., SendGrid, Nodemailer) to send a formatted invitation email.
    // For simplicity, we are relying on Firebase's built-in email templates, which you should configure in the Firebase console.
    // The `sendPasswordResetEmail` function is client-side, so we construct the link and would send it via a service here.
    console.log(`Password reset link for ${email}: ${passwordResetLink}`);


    // Create user profile in Firestore
    const newUserDocRef = doc(db, 'users', userRecord.uid);
    const newUser: Omit<User, 'id'> = {
        name,
        email,
        role,
        tenant_id: tenantId,
        branch_ids: branchIds,
        avatarUrl: `https://picsum.photos/seed/${name}/100/100`,
        status: 'invited',
    };
    
    await setDoc(newUserDocRef, {
        ...newUser,
        createdAt: serverTimestamp(),
    });

    res.status(200).json({ message: 'User invited successfully!', userId: userRecord.uid });

  } catch (error: any) {
    console.error('Error inviting user:', error);
    res.status(500).json({ error: error.message || 'An unexpected error occurred.' });
  }
}
