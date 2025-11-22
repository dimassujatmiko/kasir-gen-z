
// Import the functions you need from the SDKs you need
import { initializeApp, getApps, getApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";

// Your web app's Firebase configuration
const firebaseConfig = {
  "projectId": "studio-4504437334-70b89",
  "appId": "1:54539026198:web:de4c6828ffe33ce8fd1a37",
  "apiKey": "AIzaSyBtanw4IO7Aq6c23n9_uljXBVnXa9n5Iic",
  "authDomain": "studio-4504437334-70b89.firebaseapp.com",
  "measurementId": "",
  "messagingSenderId": "54539026198"
};

// Initialize Firebase
const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
const db = getFirestore(app);
const auth = getAuth(app);

export { app, db, auth };
