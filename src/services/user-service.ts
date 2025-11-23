'use server';

import { inviteUser, type InviteUserInput } from '@/ai/flows/invite-user-flow';

export async function handleInviteUser(input: InviteUserInput) {
    try {
        const result = await inviteUser(input);
        return result;
    } catch (error) {
        console.error("Error calling invite user flow:", error);
        return {
            success: false,
            message: "An unexpected error occurred while trying to invite the user."
        }
    }
}
