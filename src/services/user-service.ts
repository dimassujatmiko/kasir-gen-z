
'use server';

import { inviteUser, type InviteUserInput } from '@/ai/flows/invite-user-flow';

export async function handleInviteUser(input: InviteUserInput) {
    try {
        const result = await inviteUser(input);
        return result;
    } catch (error) {
        console.error("Error calling invite user flow:", error);
        
        let errorMessage = "An unexpected error occurred while trying to invite the user.";
        if (error instanceof Error) {
            errorMessage = error.message;
        }

        return {
            success: false,
            message: errorMessage
        }
    }
}
