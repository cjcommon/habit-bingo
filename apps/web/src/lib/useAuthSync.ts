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
import { activeProfile, type RootStore } from "./storage";

export type SyncStatus = "idle" | "offline" | "syncing" | "synced" | "error";

export type SyncConflict = {
  local: RootStore;
  remote: RootStore;
  remoteUpdatedAt: number;
};

function isMostlyEmpty(root: RootStore): boolean {
  try {
    const data = activeProfile(root).data;
    const stamps = data.stampsByPeriod;
    const stampCount =
      Object.keys(stamps.daily).length +
      Object.keys(stamps.weekly).length +
      Object.keys(stamps.monthly).length;
    return Object.keys(data.dailyLog ?? {}).length === 0 && stampCount <= 1;
  } catch {
    return true;
  }
}

export function useAuthSync(
  root: RootStore,
  applyRoot: (next: RootStore) => void,
) {
  const [user, setUser] = useState<User | null>(null);
  const [status, setStatus] = useState<SyncStatus>(
    isFirebaseConfigured() ? "idle" : "offline",
  );
  const [error, setError] = useState<string>("");
  const [conflict, setConflict] = useState<SyncConflict | null>(null);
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
      setConflict(null);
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
          setReady(true);
          setStatus("synced");
          return;
        }

        const remoteNewer = remote.updatedAt > localAt;
        const localNewer = localAt > remote.updatedAt;
        const bothHaveData = !isMostlyEmpty(local) && !isMostlyEmpty(remote.payload);

        if (remoteNewer && localNewer === false && bothHaveData && localAt > 0) {
          setConflict({
            local,
            remote: { ...remote.payload, updatedAt: remote.updatedAt },
            remoteUpdatedAt: remote.updatedAt,
          });
          setStatus("idle");
          return;
        }

        if (remoteNewer) {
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
    if (!user || conflict) return undefined;
    return subscribeCloudState(user.uid, (doc) => {
      if (doc.updatedAt <= lastCloudAt.current) return;
      lastCloudAt.current = doc.updatedAt;
      skipNextPush.current = true;
      applyRoot({ ...doc.payload, updatedAt: doc.updatedAt });
      setStatus("synced");
    });
  }, [user, applyRoot, conflict]);

  useEffect(() => {
    if (!user || !ready || conflict) return undefined;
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
  }, [user, root, ready, conflict]);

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
    setConflict(null);
  }

  async function wipeCloudOnly() {
    if (!user) return;
    await deleteCloudState(user.uid);
    lastCloudAt.current = 0;
  }

  function suppressNextPush() {
    skipNextPush.current = true;
  }

  async function resolveConflict(choice: "local" | "cloud") {
    if (!conflict || !user) return;
    setStatus("syncing");
    try {
      if (choice === "cloud") {
        skipNextPush.current = true;
        lastCloudAt.current = conflict.remoteUpdatedAt;
        applyRoot(conflict.remote);
      } else {
        lastCloudAt.current = await pushCloudState(user.uid, conflict.local);
        applyRoot(conflict.local);
      }
      setConflict(null);
      setReady(true);
      setStatus("synced");
    } catch (err) {
      setStatus("error");
      setError(err instanceof Error ? err.message : "同期の解決に失敗しました");
    }
  }

  async function deleteAccount() {
    setError("");
    setStatus("syncing");
    try {
      const result = await deleteAccountAndCloud();
      setUser(null);
      setReady(false);
      setStatus("idle");
      setConflict(null);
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
    conflict,
    resolveConflict,
    login,
    logout,
    wipeCloudOnly,
    suppressNextPush,
    deleteAccount,
  };
}
