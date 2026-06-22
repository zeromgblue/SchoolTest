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
import type { Subject } from "@/lib/types";

const COL = "subjects";

export interface SubjectInput {
  code: string;
  name: string;
  classroomId: string;
  teacherId: string;
  credit?: number;
}

function mapSubject(id: string, data: Record<string, unknown>): Subject {
  return { id, ...(data as Omit<Subject, "id">) };
}

export async function listSubjects(): Promise<Subject[]> {
  const snap = await getDocs(collection(db, COL));
  return snap.docs
    .map((d) => mapSubject(d.id, d.data() as Record<string, unknown>))
    .sort((a, b) => a.code.localeCompare(b.code));
}

export async function listSubjectsByClassroom(
  classroomId: string,
): Promise<Subject[]> {
  const snap = await getDocs(
    query(collection(db, COL), where("classroomId", "==", classroomId)),
  );
  return snap.docs.map((d) =>
    mapSubject(d.id, d.data() as Record<string, unknown>),
  );
}

export async function listSubjectsByTeacher(
  teacherId: string,
): Promise<Subject[]> {
  const snap = await getDocs(
    query(collection(db, COL), where("teacherId", "==", teacherId)),
  );
  return snap.docs.map((d) =>
    mapSubject(d.id, d.data() as Record<string, unknown>),
  );
}

export async function getSubject(id: string): Promise<Subject | null> {
  const snap = await getDoc(doc(db, COL, id));
  if (!snap.exists()) return null;
  return mapSubject(id, snap.data() as Record<string, unknown>);
}

export async function createSubject(input: SubjectInput): Promise<string> {
  const ref = await addDoc(collection(db, COL), {
    code: input.code.trim(),
    name: input.name.trim(),
    classroomId: input.classroomId,
    teacherId: input.teacherId,
    credit: input.credit ?? 0,
    createdAt: serverTimestamp(),
  });
  return ref.id;
}

export async function updateSubject(
  id: string,
  input: Partial<SubjectInput>,
): Promise<void> {
  await updateDoc(doc(db, COL, id), {
    ...input,
    updatedAt: serverTimestamp(),
  });
}

export async function deleteSubject(id: string): Promise<void> {
  await deleteDoc(doc(db, COL, id));
}
