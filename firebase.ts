
// Use compat imports to resolve "no exported member" errors when modular SDK is not available or misconfigured
import firebase from 'firebase/compat/app';
import 'firebase/compat/firestore';
import 'firebase/compat/auth';

/**
 * Firebase Configuration for project: tasky-83ddf
 */
const firebaseConfig = {
  apiKey: "AIzaSyD_RF7VlOB1-EmANt2lE6cwrtVls6SrjbA",
  authDomain: "task-1577b.firebaseapp.com",
  projectId: "task-1577b",
  storageBucket: "task-1577b.firebasestorage.app",
  messagingSenderId: "531890523207",
  appId: "1:531890523207:web:755d7a91477687f3d8b562",
  measurementId: "G-633C4SXKRL"
};

// Initialize Firebase using compat syntax to avoid "no exported member" errors
const app = !firebase.apps.length ? firebase.initializeApp(firebaseConfig) : firebase.app();
export const db = app.firestore();
export const auth = app.auth();
