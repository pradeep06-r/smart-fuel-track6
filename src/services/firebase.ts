import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  User,
} from 'firebase/auth';
import {
  getFirestore,
  collection,
  doc,
  getDocs,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  serverTimestamp,
} from 'firebase/firestore';

// Default config matching firebase-applet-config.json
export const firebaseConfig = {
  projectId: "flowing-dolphin-qthv3",
  appId: "1:22819036021:web:441606b15033227e19d13c",
  apiKey: "AIzaSyDgtzuO6X-a1rBC7yJCKHv4wzQdkbdRfjo",
  authDomain: "flowing-dolphin-qthv3.firebaseapp.com",
  firestoreDatabaseId: "ai-studio-ac68cde8-16a9-4870-b9a4-7de447a92581",
  storageBucket: "flowing-dolphin-qthv3.firebasestorage.app",
  messagingSenderId: "22819036021",
};

let app: any = null;
let auth: any = null;
let db: any = null;
let isFirebaseAvailable = false;

try {
  app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
  auth = getAuth(app);
  // Pass databaseId if provided
  db = firebaseConfig.firestoreDatabaseId 
    ? getFirestore(app, firebaseConfig.firestoreDatabaseId)
    : getFirestore(app);
  isFirebaseAvailable = true;
} catch (err) {
  console.warn('Firebase initialization in fallback mode:', err);
}

export {
  app,
  auth,
  db,
  isFirebaseAvailable,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  collection,
  doc,
  getDocs,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  serverTimestamp,
};
export type { User };
