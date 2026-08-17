import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getFirestore, type Firestore } from "firebase-admin/firestore";

let db: Firestore | null = null;

function getPrivateKey(): string {
  const key = process.env.FIREBASE_PRIVATE_KEY;
  if (!key) {
    throw new Error("FIREBASE_PRIVATE_KEY is not set");
  }
  return key.replace(/\\n/g, "\n");
}

function initializeFirebaseApp(): void {
  if (getApps().length > 0) {
    return;
  }

  const projectId = process.env.FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;

  if (!projectId || !clientEmail) {
    throw new Error(
      "FIREBASE_PROJECT_ID and FIREBASE_CLIENT_EMAIL must be set",
    );
  }

  initializeApp({
    credential: cert({
      projectId,
      clientEmail,
      privateKey: getPrivateKey(),
    }),
  });
}

export function getDb(): Firestore {
  if (db) {
    return db;
  }

  initializeFirebaseApp();
  db = getFirestore();
  return db;
}
