"use client";

import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from "firebase/firestore";
import { db } from "@/lib/firebase/client";
import type { ScheduleSlot } from "@/lib/types";

const COL = "schedules";

export interface ScheduleInput {
  classroomId: string;
  subjectId: string;
  teacherId: string;
  dayOfWeek: number;
  period: number;
  room?: string;
}

function mapSlot(id: string, data: Record<string, unknown>): ScheduleSlot {
  return { id, ...(data as Omit<ScheduleSlot, "id">) };
}

export async function listSchedules(): Promise<ScheduleSlot[]> {
  const snap = await getDocs(collection(db, COL));
  return snap.docs
    .map((d) => mapSlot(d.id, d.data() as Record<string, unknown>))
    .sort((a, b) => a.dayOfWeek - b.dayOfWeek || a.period - b.period);
}

export async function listScheduleByClassroom(
  classroomId: string,
): Promise<ScheduleSlot[]> {
  const snap = await getDocs(
    query(collection(db, COL), where("classroomId", "==", classroomId)),
  );
  return snap.docs
    .map((d) => mapSlot(d.id, d.data() as Record<string, unknown>))
    .sort((a, b) => a.dayOfWeek - b.dayOfWeek || a.period - b.period);
}

export async function listScheduleByTeacher(
  teacherId: string,
): Promise<ScheduleSlot[]> {
  const snap = await getDocs(
    query(collection(db, COL), where("teacherId", "==", teacherId)),
  );
  return snap.docs
    .map((d) => mapSlot(d.id, d.data() as Record<string, unknown>))
    .sort((a, b) => a.dayOfWeek - b.dayOfWeek || a.period - b.period);
}

export async function getScheduleSlot(id: string): Promise<ScheduleSlot | null> {
  const snap = await getDoc(doc(db, COL, id));
  if (!snap.exists()) return null;
  return mapSlot(id, snap.data() as Record<string, unknown>);
}

export async function createScheduleSlot(
  input: ScheduleInput,
): Promise<string> {
  const ref = await addDoc(collection(db, COL), {
    classroomId: input.classroomId,
    subjectId: input.subjectId,
    teacherId: input.teacherId,
    dayOfWeek: input.dayOfWeek,
    period: input.period,
    room: input.room ?? null,
    createdAt: serverTimestamp(),
  });
  return ref.id;
}

export async function updateScheduleSlot(
  id: string,
  input: Partial<ScheduleInput>,
): Promise<void> {
  await updateDoc(doc(db, COL, id), {
    ...input,
    updatedAt: serverTimestamp(),
  });
}

export async function deleteScheduleSlot(id: string): Promise<void> {
  await deleteDoc(doc(db, COL, id));
}
