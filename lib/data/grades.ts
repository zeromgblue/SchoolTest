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
import type { GradeSheet } from "@/lib/types";

const COL = "grades";

export interface GradeInput {
  subjectId: string;
  classroomId: string;
  teacherId: string;
  term: string; // เช่น "2568/1"
  scores: Record<string, number>;
}

/** id ของ grade sheet — แทน '/' ด้วย '-' เพราะ doc id ห้ามมี '/' */
function sheetId(subjectId: string, term: string) {
  return `${subjectId}_${term.replaceAll("/", "-")}`;
}

export async function getGradeSheet(
  subjectId: string,
  term: string,
): Promise<GradeSheet | null> {
  const snap = await getDoc(doc(db, COL, sheetId(subjectId, term)));
  if (!snap.exists()) return null;
  return { id: snap.id, ...(snap.data() as Omit<GradeSheet, "id">) };
}

export async function saveGradeSheet(input: GradeInput): Promise<void> {
  const id = sheetId(input.subjectId, input.term);
  const ref = doc(db, COL, id);
  const existing = await getDoc(ref);
  const payload: Record<string, unknown> = {
    subjectId: input.subjectId,
    classroomId: input.classroomId,
    teacherId: input.teacherId,
    term: input.term,
    scores: input.scores,
    updatedAt: serverTimestamp(),
  };
  if (!existing.exists()) payload.createdAt = serverTimestamp();
  await setDoc(ref, payload);
}

export async function listGradeSheetsByClassroom(
  classroomId: string,
): Promise<GradeSheet[]> {
  const snap = await getDocs(
    query(collection(db, COL), where("classroomId", "==", classroomId)),
  );
  return snap.docs.map((d) => ({
    id: d.id,
    ...(d.data() as Omit<GradeSheet, "id">),
  }));
}
