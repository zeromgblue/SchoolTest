"use client";

import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  updateDoc,
} from "firebase/firestore";
import { db } from "@/lib/firebase/client";
import type { Classroom } from "@/lib/types";

const COL = "classrooms";

export interface ClassroomInput {
  name: string;
  level: string;
  room: number;
  advisorTeacherId?: string | null;
}

export async function listClassrooms(): Promise<Classroom[]> {
  const snap = await getDocs(collection(db, COL));
  return snap.docs
    .map((d) => ({ id: d.id, ...(d.data() as Omit<Classroom, "id">) }))
    .sort((a, b) => a.name.localeCompare(b.name, "th"));
}

export async function getClassroom(id: string): Promise<Classroom | null> {
  const snap = await getDoc(doc(db, COL, id));
  if (!snap.exists()) return null;
  return { id, ...(snap.data() as Omit<Classroom, "id">) };
}

export async function createClassroom(input: ClassroomInput): Promise<string> {
  const ref = await addDoc(collection(db, COL), {
    name: input.name.trim(),
    level: input.level.trim(),
    room: input.room,
    advisorTeacherId: input.advisorTeacherId ?? null,
    createdAt: serverTimestamp(),
  });
  return ref.id;
}

export async function updateClassroom(
  id: string,
  input: Partial<ClassroomInput>,
): Promise<void> {
  await updateDoc(doc(db, COL, id), {
    ...input,
    updatedAt: serverTimestamp(),
  });
}

export async function deleteClassroom(id: string): Promise<void> {
  await deleteDoc(doc(db, COL, id));
}
