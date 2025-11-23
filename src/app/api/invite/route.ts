
import { NextResponse, type NextRequest } from 'next/server'
import { initializeApp, getApps, cert } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import { UserRole } from '@/lib/types';

// Initialize Firebase Admin SDK
if (!getApps().length) {
  initializeApp({
    credential: cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_KEY!))
  });
}

const db = getFirestore();

export async function POST(request: NextRequest) {
  try {
    const { email, role, branchIds, tenant_id } = await request.json();

    if (!email || !role || !branchIds || !tenant_id) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    // 1. Create user in Firebase Auth
    const userRecord = await getAuth().createUser({
      email: email,
      emailVerified: false,
      // You can set a temporary random password, user will reset it.
      password: Math.random().toString(36).slice(-8), 
    });

    // 2. Create user profile in Firestore
    const userDocRef = db.collection('users').doc(userRecord.uid);
    await userDocRef.set({
      email: email,
      role: role,
      branch_ids: branchIds,
      tenant_id: tenant_id,
      name: email.split('@')[0], // Default name
      avatarUrl: `https://picsum.photos/seed/${userRecord.uid}/100/100`,
      createdAt: new Date().toISOString(),
      invited: true, // Flag to indicate user was invited
    });

    // Optionally, send a password reset email so the user can set their own password
    const passwordResetLink = await getAuth().generatePasswordResetLink(email);
    // You could use a transactional email service (like SendGrid, Mailgun) to send a prettier email.
    // For now, the user is created and can use the "Forgot Password" flow.
    console.log(`User created. Password reset link (for development): ${passwordResetLink}`);


    return NextResponse.json({ message: 'User invited successfully', userId: userRecord.uid });

  } catch (error: any) {
    console.error('Error inviting user:', error);
    
    let errorMessage = 'An unexpected error occurred.';
    if (error.code === 'auth/email-already-exists') {
        errorMessage = 'This email address is already in use by an existing user.';
    }

    return NextResponse.json({ error: errorMessage }, { status: 500 });
  }
}
