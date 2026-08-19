import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut as firebaseSignOut,
  type User,
} from "firebase/auth";
import { doc, getDoc, onSnapshot, setDoc } from "firebase/firestore";
import { getFirebaseAuth, getFirebaseDb, isFirebaseConfigured } from "./firebase";
import type { AppPersist } from "./storage";

export type CloudDoc = {
  updatedAt: number;
  payload: AppPersist;
};

function stateRef(uid: string) {
  const db = getFirebaseDb();
  if (!db) throw new Error("Firebase is not configured");
  return doc(db, "users", uid, "sync", "state");
}

export async function pullCloudState(uid: string): Promise<CloudDoc | null> {
  const snap = await getDoc(stateRef(uid));
  if (!snap.exists()) return null;
  const data = snap.data() as CloudDoc;
  if (!data?.payload) return null;
  return data;
}

export async function pushCloudState(uid: string, payload: AppPersist): Promise<number> {
  const updatedAt = Date.now();
  await setDoc(stateRef(uid), {
    updatedAt,
    payload: { ...payload, updatedAt },
  });
  return updatedAt;
}

export function subscribeCloudState(
  uid: string,
  onData: (doc: CloudDoc) => void,
): () => void {
  return onSnapshot(stateRef(uid), (snap) => {
    if (!snap.exists() || snap.metadata.hasPendingWrites) return;
    const data = snap.data() as CloudDoc;
    if (data?.payload) onData(data);
  });
}

export function watchAuth(callback: (user: User | null) => void): () => void {
  const auth = getFirebaseAuth();
  if (!auth) {
    callback(null);
    return () => undefined;
  }
  return onAuthStateChanged(auth, callback);
}

export async function signInWithGoogle(): Promise<User> {
  const auth = getFirebaseAuth();
  if (!auth || !isFirebaseConfigured()) {
    throw new Error("Firebase の Web 設定がありません");
  }
  const result = await signInWithPopup(auth, new GoogleAuthProvider());
  return result.user;
}

export async function signOut(): Promise<void> {
  const auth = getFirebaseAuth();
  if (!auth) return;
  await firebaseSignOut(auth);
}
