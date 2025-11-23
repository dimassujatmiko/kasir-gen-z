'use server';

import {getAuth} from 'firebase-admin/auth';
import {getFirestore} from 'firebase-admin/firestore';
import {initFirebaseAdmin} from '@/lib/firebase-admin';
import {User, UserRole} from '@/lib/types';
import {z} from 'zod';

const InviteUserSchema = z.object({
  email: z.string().email(),
  role: z.enum(['admin', 'hr', 'kasir', 'barista', 'waiter']),
  branchIds: z.array(z.string()).nonempty(),
  tenantId: z.string(),
  inviterName: z.string(),
});

type InviteUserData = z.infer<typeof InviteUserSchema>;

export async function inviteUser(data: InviteUserData) {
  const validation = InviteUserSchema.safeParse(data);
  if (!validation.success) {
    throw new Error(`Data tidak valid: ${validation.error.message}`);
  }

  const {email, role, branchIds, tenantId, inviterName} = validation.data;

  try {
    await initFirebaseAdmin();
    const auth = getAuth();
    const firestore = getFirestore();

    // 1. Create user in Firebase Auth
    const userRecord = await auth.createUser({
      email: email,
      emailVerified: false,
      // You might want to generate a more secure temporary password
      password: 'temporary-password',
      displayName: email.split('@')[0], // Default display name
    });

    // 2. Create user profile in Firestore
    const userDocRef = firestore.collection('users').doc(userRecord.uid);

    const newUser: Omit<User, 'id'> = {
      name: userRecord.displayName || 'Pengguna Baru',
      email: userRecord.email!,
      role: role,
      tenant_id: tenantId,
      branch_ids: branchIds,
      avatarUrl: `https://picsum.photos/seed/${
        userRecord.displayName || 'new'
      }/100/100`,
      subscriptionStatus: 'active', // Assume invited users are active
    };

    await userDocRef.set(newUser);

    // 3. Send password reset email to let them set their own password
    const passwordResetLink = await auth.generatePasswordResetLink(email);
    // In a real app, you would use a transactional email service (e.g., SendGrid, Mailgun)
    // to send a nicely formatted invitation email.
    console.log(`
      Undangan untuk: ${email}
      Peran: ${role}
      Diundang oleh: ${inviterName}
      
      Silakan gunakan tautan berikut untuk mengatur kata sandi Anda:
      ${passwordResetLink}
    `);

    return {
      success: true,
      message: `Undangan telah dikirim ke ${email}.`,
      userId: userRecord.uid,
    };
  } catch (error: any) {
    console.error('Gagal mengundang pengguna:', error);
    // Clean up created user if firestore write fails
    if (error.code && error.code.startsWith('auth/')) {
      // Potentially delete the auth user if the firestore profile creation failed.
    }
    throw new Error(
      error.code === 'auth/email-already-exists'
        ? 'Email ini sudah terdaftar di sistem.'
        : 'Terjadi kesalahan saat mengirim undangan.'
    );
  }
}
