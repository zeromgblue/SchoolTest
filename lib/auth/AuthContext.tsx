"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut as fbSignOut,
} from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { auth, db } from "@/lib/firebase/client";
import type { UserProfile } from "@/lib/types";

type AuthState =
  | { status: "loading" }
  | { status: "anonymous" }
  | { status: "authenticated"; profile: UserProfile };

interface AuthContextValue {
  state: AuthState;
  /** shortcut: profile ปัจจุบัน หรือ null */
  profile: UserProfile | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<UserProfile>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

async function loadProfile(uid: string): Promise<UserProfile | null> {
  const snap = await getDoc(doc(db, "users", uid));
  if (!snap.exists()) return null;
  return { uid, ...(snap.data() as Omit<UserProfile, "uid">) };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ status: "loading" });

  useEffect(() => {
    // state เริ่มที่ loading เสมอเพื่อกัน hydration mismatch;
    // จะเปลี่ยนก็ต่อเมื่อ onAuthStateChanged + โหลด profile เสร็จ
    const unsub = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        setState({ status: "anonymous" });
        return;
      }
      try {
        const profile = await loadProfile(user.uid);
        if (profile) {
          setState({ status: "authenticated", profile });
        } else {
          // มีบัญชี Auth แต่ยังไม่มี profile (เช่น seed ไม่สมบูรณ์) → ออกจากระบบ
          await fbSignOut(auth);
          setState({ status: "anonymous" });
        }
      } catch (err) {
        console.error("โหลดข้อมูลผู้ใช้ไม่สำเร็จ:", err);
        setState({ status: "anonymous" });
      }
    });
    return () => unsub();
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      state,
      profile: state.status === "authenticated" ? state.profile : null,
      loading: state.status === "loading",
      async signIn(email, password) {
        const cred = await signInWithEmailAndPassword(
          auth,
          email.trim(),
          password,
        );
        const profile = await loadProfile(cred.user.uid);
        if (!profile) {
          // สำหรับกรณีที่ context ยังไม่ทันอัปเดต — โยน error ให้หน้า login แจ้ง
          await fbSignOut(auth);
          throw new Error("NO_PROFILE");
        }
        return profile;
      },
      async signOut() {
        await fbSignOut(auth);
      },
    }),
    [state],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth ต้องใช้ภายใน <AuthProvider>");
  return ctx;
}
