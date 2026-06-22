"use client";

import { getApps, initializeApp } from "firebase/app";
import {
  getAuth,
  createUserWithEmailAndPassword,
  signOut as fbSignOut,
} from "firebase/auth";
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from "firebase/firestore";
import { db } from "@/lib/firebase/client";
import { firebaseConfig } from "@/lib/firebase/config";
import type { Role, UserProfile } from "@/lib/types";

const COL = "users";

/** Auth instance แยกสำหรับสร้างบัญชี โดยไม่กระทบ session ของผู้ใช้ปัจจุบัน */
function secondaryAuth() {
  const existing = getApps().find((a) => a.name === "secondary");
  const secApp = existing ?? initializeApp(firebaseConfig, "secondary");
  return getAuth(secApp);
}

export interface CreateUserInput {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  role: Role;
  classroomId?: string | null;
  studentNumber?: number | null;
  phone?: string | null;
}

export async function createUser(
  input: CreateUserInput,
): Promise<UserProfile> {
  const secAuth = secondaryAuth();
  const cred = await createUserWithEmailAndPassword(
    secAuth,
    input.email.trim(),
    input.password,
  );
  const uid = cred.user.uid;
  await fbSignOut(secAuth).catch(() => {});

  const profile = {
    email: input.email.trim(),
    role: input.role,
    firstName: input.firstName.trim(),
    lastName: input.lastName.trim(),
    classroomId: input.classroomId ?? null,
    studentNumber: input.studentNumber ?? null,
    phone: input.phone ?? null,
  };
  await setDoc(doc(db, COL, uid), { ...profile, createdAt: serverTimestamp() });
  return { uid, ...profile };
}

export async function listUsers(): Promise<UserProfile[]> {
  const snap = await getDocs(collection(db, COL));
  return snap.docs.map((d) => ({
    uid: d.id,
    ...(d.data() as Omit<UserProfile, "uid">),
  }));
}

export async function listUsersByRole(role: Role): Promise<UserProfile[]> {
  const snap = await getDocs(
    query(collection(db, COL), where("role", "==", role)),
  );
  return snap.docs.map((d) => ({
    uid: d.id,
    ...(d.data() as Omit<UserProfile, "uid">),
  }));
}

export async function listStudentsByClassroom(
  classroomId: string,
): Promise<UserProfile[]> {
  const snap = await getDocs(
    query(
      collection(db, COL),
      where("role", "==", "student"),
      where("classroomId", "==", classroomId),
    ),
  );
  const list = snap.docs.map((d) => ({
    uid: d.id,
    ...(d.data() as Omit<UserProfile, "uid">),
  }));
  return list.sort((a, b) => (a.studentNumber ?? 0) - (b.studentNumber ?? 0));
}

export async function getUser(uid: string): Promise<UserProfile | null> {
  const snap = await getDoc(doc(db, COL, uid));
  if (!snap.exists()) return null;
  return { uid, ...(snap.data() as Omit<UserProfile, "uid">) };
}

export async function updateUser(
  uid: string,
  data: Partial<Omit<UserProfile, "uid" | "email" | "createdAt">>,
): Promise<void> {
  await updateDoc(doc(db, COL, uid), {
    ...data,
    updatedAt: serverTimestamp(),
  });
}

/**
 * ลบ profile doc ของผู้ใช้
 * หมายเหตุ: บัญชี Firebase Auth ยังคงอยู่ (ลบจากฝั่ง client ไม่ได้)
 * แต่ผู้ใช้จะล็อกอินเข้าระบบไม่ได้เพราะไม่มี profile
 */
export async function deleteUser(uid: string): Promise<void> {
  await deleteDoc(doc(db, COL, uid));
}
