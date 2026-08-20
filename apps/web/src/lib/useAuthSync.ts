import { useEffect, useRef, useState } from "react";
import type { User } from "firebase/auth";
import { isFirebaseConfigured } from "./firebase";
import {
  deleteAccountAndCloud,
  deleteCloudState,
  pullCloudState,
  pushCloudState,
  signInWithGoogle,
  signOut,
  subscribeCloudState,
  watchAuth,
} from "./sync";
import type { RootStore } from "./storage";

export type SyncStatus = "idle" | "offline" | "syncing" | "synced" | "error";

export function useAuthSync(
  root: RootStore,
  applyRoot: (next: RootStore) => void,
) {
  const [user, setUser] = useState<User | null>(null);
  const [status, setStatus] = useState<SyncStatus>(
    isFirebaseConfigured() ? "idle" : "offline",
  );
  const [error, setError] = useState<string>("");
  const rootRef = useRef(root);
  rootRef.current = root;
  const lastCloudAt = useRef(0);
  const skipNextPush = useRef(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!isFirebaseConfigured()) return undefined;
    return watchAuth(async (nextUser) => {
      setUser(nextUser);
      setError("");
      setReady(false);
      if (!nextUser) {
        setStatus("idle");
        return;
      }
      setStatus("syncing");
      try {
        const remote = await pullCloudState(nextUser.uid);
        const local = rootRef.current;
        const localAt = local.updatedAt ?? 0;
        if (!remote) {
          lastCloudAt.current = await pushCloudState(nextUser.uid, local);
        } else if (remote.updatedAt > localAt) {
          skipNextPush.current = true;
          lastCloudAt.current = remote.updatedAt;
          applyRoot({ ...remote.payload, updatedAt: remote.updatedAt });
        } else {
          lastCloudAt.current = await pushCloudState(nextUser.uid, local);
        }
        setReady(true);
        setStatus("synced");
      } catch (err) {
        setStatus("error");
        setError(err instanceof Error ? err.message : "同期に失敗しました");
      }
    });
  }, [applyRoot]);

  useEffect(() => {
    if (!user) return undefined;
    return subscribeCloudState(user.uid, (doc) => {
      if (doc.updatedAt <= lastCloudAt.current) return;
      lastCloudAt.current = doc.updatedAt;
      skipNextPush.current = true;
      applyRoot({ ...doc.payload, updatedAt: doc.updatedAt });
      setStatus("synced");
    });
  }, [user, applyRoot]);

  useEffect(() => {
    if (!user || !ready) return undefined;
    if (skipNextPush.current) {
      skipNextPush.current = false;
      return undefined;
    }
    const timer = window.setTimeout(() => {
      setStatus("syncing");
      pushCloudState(user.uid, rootRef.current)
        .then((at) => {
          lastCloudAt.current = at;
          setStatus("synced");
        })
        .catch((err: unknown) => {
          setStatus("error");
          setError(err instanceof Error ? err.message : "同期に失敗しました");
        });
    }, 800);
    return () => window.clearTimeout(timer);
  }, [user, root, ready]);

  async function login() {
    setError("");
    setStatus("syncing");
    try {
      await signInWithGoogle();
    } catch (err) {
      setStatus("error");
      setError(err instanceof Error ? err.message : "ログインに失敗しました");
    }
  }

  async function logout() {
    await signOut();
    setUser(null);
    setStatus("idle");
  }

  async function wipeCloudOnly() {
    if (!user) return;
    await deleteCloudState(user.uid);
    lastCloudAt.current = 0;
  }

  /** Prevent the next local change from overwriting cloud (e.g. local-only wipe). */
  function suppressNextPush() {
    skipNextPush.current = true;
  }

  async function deleteAccount() {
    setError("");
    setStatus("syncing");
    try {
      const result = await deleteAccountAndCloud();
      setUser(null);
      setReady(false);
      setStatus("idle");
      return result;
    } catch (err) {
      setStatus("error");
      const message = err instanceof Error ? err.message : "アカウント削除に失敗しました";
      setError(message);
      throw err;
    }
  }

  return {
    configured: isFirebaseConfigured(),
    user,
    status,
    error,
    login,
    logout,
    wipeCloudOnly,
    suppressNextPush,
    deleteAccount,
  };
}
