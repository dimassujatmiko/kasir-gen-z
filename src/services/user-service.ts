
'use server';

import { deleteUser, type DeleteUserInput } from '@/ai/flows/delete-user-flow';

export async function handleDeleteUser(input: DeleteUserInput) {
    try {
        const result = await deleteUser(input);
        return result;
    } catch (error) {
        console.error("Error calling delete user flow:", error);
        
        let errorMessage = "An unexpected error occurred while trying to delete the user.";
        if (error instanceof Error) {
            errorMessage = error.message;
        }

        return {
            success: false,
            message: errorMessage
        }
    }
}
