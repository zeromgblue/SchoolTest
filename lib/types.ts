import type { Timestamp } from "firebase/firestore";

/** บทบาทผู้ใช้ในระบบ */
export type Role = "student" | "teacher" | "admin";

/** สถานะการเข้าเรียน */
export type AttendanceStatus = "present" | "absent" | "late" | "leave";

/** ข้อมูลผู้ใช้ — เก็บที่ users/{uid} (uid ตรงกับ Firebase Auth uid) */
export interface UserProfile {
  uid: string;
  email: string;
  role: Role;
  firstName: string; // ชื่อ
  lastName: string; // นามสกุล
  /** นักเรียนเท่านั้น — id ของห้องเรียนที่สังกัด */
  classroomId?: string | null;
  /** นักเรียนเท่านั้น — เลขที่ในห้อง */
  studentNumber?: number | null;
  phone?: string | null;
  createdAt?: Timestamp;
}

/** ห้องเรียน — classrooms/{id} เช่น ม.5/2 */
export interface Classroom {
  id: string;
  name: string; // "ม.5/2"
  level: string; // "ม.5"
  room: number; // 2
  /** ครูที่ปรึกษา */
  advisorTeacherId?: string | null;
  createdAt?: Timestamp;
}

/**
 * รายวิชา (section) — subjects/{id}
 * หมายถึง "วิชา + ห้อง + ครูผู้สอน" หนึ่งชุด
 */
export interface Subject {
  id: string;
  code: string; // "ว32101"
  name: string; // "คณิตศาสตร์"
  classroomId: string;
  teacherId: string;
  credit?: number;
  createdAt?: Timestamp;
}

/** ช่องตารางเรียน 1 คาบ — schedules/{id} */
export interface ScheduleSlot {
  id: string;
  classroomId: string;
  subjectId: string;
  teacherId: string;
  dayOfWeek: number; // 0 = อาทิตย์ ... 6 = เสาร์
  period: number; // คาบที่ 1, 2, 3 ...
  room?: string;
  createdAt?: Timestamp;
}

/**
 * การเช็กชื่อคาบเรียนหนึ่งคาบ — attendance/{id}
 * เก็บเป็น map ของสถานะแต่ละนักเรียน เพื่อเขียน atomic และเช็ก rule ง่าย
 */
export interface AttendanceSession {
  id: string;
  subjectId: string;
  classroomId: string;
  teacherId: string;
  date: string; // YYYY-MM-DD
  records: Record<string, AttendanceStatus>; // studentUid -> status
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

/** คะแนนรายวิชาต่อภาคเรียน — grades/{id} */
export interface GradeSheet {
  id: string;
  subjectId: string;
  classroomId: string;
  teacherId: string;
  term: string; // "2568/1"
  scores: Record<string, number>; // studentUid -> คะแนนรวม
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export const ROLE_LABEL: Record<Role, string> = {
  student: "นักเรียน",
  teacher: "ครู",
  admin: "ผู้ดูแลระบบ",
};

export const ATTENDANCE_LABEL: Record<AttendanceStatus, string> = {
  present: "มาเรียน",
  absent: "ขาด",
  late: "สาย",
  leave: "ลา",
};

/** ชื่อวันแบบไทย (index ตาม dayOfWeek 0-6) */
export const DAY_LABEL = [
  "อาทิตย์",
  "จันทร์",
  "อังคาร",
  "พุธ",
  "พฤหัสบดี",
  "ศุกร์",
  "เสาร์",
];
