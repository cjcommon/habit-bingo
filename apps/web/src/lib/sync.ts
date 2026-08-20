import {
  GoogleAuthProvider,
  deleteUser,
  onAuthStateChanged,
  signInWithPopup,
  signOut as firebaseSignOut,
  type User,
} from "firebase/auth";
import { deleteDoc, doc, getDoc, onSnapshot, setDoc } from "firebase/firestore";
import { getFirebaseAuth, getFirebaseDb, isFirebaseConfigured } from "./firebase";
import type { RootStore } from "./storage";

export type CloudDoc = {
  updatedAt: number;
  payload: RootStore;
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

export async function pushCloudState(uid: string, payload: RootStore): Promise<number> {
  const updatedAt = Date.now();
  await setDoc(stateRef(uid), {
    updatedAt,
    payload: { ...payload, updatedAt },
  });
  return updatedAt;
}

export async function deleteCloudState(uid: string): Promise<void> {
  await deleteDoc(stateRef(uid));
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

/** Deletes Firestore sync doc and Auth user. May require recent login. */
export async function deleteAccountAndCloud(): Promise<{ authDeleted: boolean }> {
  const auth = getFirebaseAuth();
  const user = auth?.currentUser;
  if (!user) throw new Error("ログインしていません");
  await deleteCloudState(user.uid);
  try {
    await deleteUser(user);
    return { authDeleted: true };
  } catch (err) {
    await firebaseSignOut(auth!);
    const message = err instanceof Error ? err.message : String(err);
    if (message.includes("requires-recent-login")) {
      throw new Error(
        "クラウド上のデータは削除しました。アカウント自体の削除には再ログインが必要です。もう一度 Google でログインしてから、再度お試しください。",
      );
    }
    throw err instanceof Error ? err : new Error("アカウント削除に失敗しました");
  }
}
