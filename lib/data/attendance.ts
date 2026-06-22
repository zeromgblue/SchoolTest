"use client";

import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  where,
} from "firebase/firestore";
import { db } from "@/lib/firebase/client";
import type { AttendanceSession, AttendanceStatus } from "@/lib/types";

const COL = "attendance";

export interface AttendanceInput {
  subjectId: string;
  classroomId: string;
  teacherId: string;
  date: string; // YYYY-MM-DD
  records: Record<string, AttendanceStatus>;
}

/** id ของ session ใช้รูปแบบคงที่เพื่อ upsert ง่าย */
function sessionId(subjectId: string, date: string) {
  return `${subjectId}_${date}`;
}

export async function getAttendanceSession(
  subjectId: string,
  date: string,
): Promise<AttendanceSession | null> {
  const snap = await getDoc(doc(db, COL, sessionId(subjectId, date)));
  if (!snap.exists()) return null;
  return { id: snap.id, ...(snap.data() as Omit<AttendanceSession, "id">) };
}

export async function saveAttendanceSession(
  input: AttendanceInput,
): Promise<void> {
  const id = sessionId(input.subjectId, input.date);
  const ref = doc(db, COL, id);
  const existing = await getDoc(ref);
  const payload: Record<string, unknown> = {
    subjectId: input.subjectId,
    classroomId: input.classroomId,
    teacherId: input.teacherId,
    date: input.date,
    records: input.records,
    updatedAt: serverTimestamp(),
  };
  if (!existing.exists()) payload.createdAt = serverTimestamp();
  await setDoc(ref, payload);
}

export async function listAttendanceByClassroom(
  classroomId: string,
): Promise<AttendanceSession[]> {
  const snap = await getDocs(
    query(collection(db, COL), where("classroomId", "==", classroomId)),
  );
  return snap.docs
    .map((d) => ({ id: d.id, ...(d.data() as Omit<AttendanceSession, "id">) }))
    .sort((a, b) => b.date.localeCompare(a.date)); // วันล่าสุดก่อน
}
