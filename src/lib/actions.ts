
'use server';

import { UserRole } from "./types";
import { getFirestore } from "firebase-admin/firestore";
import { getAuth } from "firebase-admin/auth";
import { initializeApp, getApps } from "firebase-admin/app";

// Initialize Firebase Admin SDK if not already initialized
if (!getApps().length) {
    initializeApp();
}

const db = getFirestore();
const auth = getAuth();
