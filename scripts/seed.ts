/**
 * Seed script — สร้างบัญชีทดลองและข้อมูลตัวอย่าง (ใช้ Admin SDK)
 *
 * วิธีรัน:
 *   1. ดาวน์โหลด service account จาก Firebase Console →
 *      Project settings → Service accounts → Generate new private key
 *      แล้วบันทึกเป็น serviceAccount.json ที่รูทโปรเจกต์
 *   2. npm run seed
 *
 * สคริปต์นี้ idempotent — รันซ้ำได้ จะอัปเดตข้อมูลทับ
 */
import fs from "node:fs";
import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { FieldValue, getFirestore } from "firebase-admin/firestore";
import type { Role } from "@/lib/types";

const saPath =
  process.env.FIREBASE_SERVICE_ACCOUNT_PATH || "./serviceAccount.json";

if (!fs.existsSync(saPath)) {
  console.error(`\n❌ ไม่พบ service account ที่: ${saPath}`);
  console.error(
    "ดาวน์โหลดได้จาก Firebase Console → Project settings → Service accounts → Generate new private key\n",
  );
  process.exit(1);
}

const serviceAccount = JSON.parse(fs.readFileSync(saPath, "utf8"));

if (getApps().length === 0) {
  initializeApp({ credential: cert(serviceAccount) });
}
const auth = getAuth();
const db = getFirestore();

function todayStr() {
  const d = new Date();
  const local = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
}

function currentTerm() {
  const d = new Date();
  const be = d.getFullYear() + 543;
  const semester = d.getMonth() >= 4 && d.getMonth() <= 8 ? 1 : 2;
  return `${be}/${semester}`;
}

interface SeedUser {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  role: Role;
  classroomId?: string;
  studentNumber?: number;
}

async function ensureUser(u: SeedUser) {
  let uid: string;
  try {
    const existing = await auth.getUserByEmail(u.email);
    uid = existing.uid;
    console.log(`  · ผู้ใช้ ${u.email} มีอยู่แล้ว (uid=${uid})`);
  } catch {
    const created = await auth.createUser({
      email: u.email,
      password: u.password,
      displayName: `${u.firstName} ${u.lastName}`,
    });
    uid = created.uid;
    console.log(`  · สร้างผู้ใช้ ${u.email} (uid=${uid})`);
  }
  await db.doc(`users/${uid}`).set(
    {
      email: u.email,
      role: u.role,
      firstName: u.firstName,
      lastName: u.lastName,
      classroomId: u.classroomId ?? null,
      studentNumber: u.studentNumber ?? null,
      createdAt: FieldValue.serverTimestamp(),
    },
    { merge: true },
  );
  return { uid, ...u };
}

async function main() {
  console.log("🌱 เริ่ม seed ข้อมูล...\n");

  console.log("สร้าง/อัปเดตผู้ใช้:");
  const adminUser = await ensureUser({
    email: "admin@school.demo",
    password: "password123",
    firstName: "ผู้ดูแล",
    lastName: "ระบบ",
    role: "admin",
  });
  const teacherUser = await ensureUser({
    email: "teacher@school.demo",
    password: "password123",
    firstName: "สมชาย",
    lastName: "ใจดี",
    role: "teacher",
  });
  const studentUser = await ensureUser({
    email: "student@school.demo",
    password: "password123",
    firstName: "สมหญิง",
    lastName: "รักเรียน",
    role: "student",
    classroomId: "c_m5_2",
    studentNumber: 1,
  });

  // ห้องเรียน
  console.log("\nสร้างห้องเรียน:");
  await db.doc("classrooms/c_m5_2").set(
    {
      name: "ม.5/2",
      level: "ม.5",
      room: 2,
      advisorTeacherId: teacherUser.uid,
      createdAt: FieldValue.serverTimestamp(),
    },
    { merge: true },
  );
  console.log("  · ม.5/2 (ครูที่ปรึกษา: " + teacherUser.firstName + ")");

  // รายวิชา
  console.log("\nสร้างรายวิชา:");
  const subjects = [
    { id: "sub_math", code: "ว32101", name: "คณิตศาสตร์", credit: 2 },
    { id: "sub_thai", code: "ท32101", name: "ภาษาไทย", credit: 2 },
    { id: "sub_eng", code: "อ32101", name: "ภาษาอังกฤษ", credit: 2 },
  ];
  for (const s of subjects) {
    await db.doc(`subjects/${s.id}`).set(
      {
        code: s.code,
        name: s.name,
        classroomId: "c_m5_2",
        teacherId: teacherUser.uid,
        credit: s.credit,
        createdAt: FieldValue.serverTimestamp(),
      },
      { merge: true },
    );
    console.log(`  · ${s.code} ${s.name}`);
  }

  // ตารางเรียน (คาบเรียนจันทร์–ศุกร์)
  console.log("\nสร้างตารางเรียน:");
  const schedule: Array<{ subjectId: string; day: number; period: number }> = [
    { subjectId: "sub_math", day: 1, period: 1 },
    { subjectId: "sub_thai", day: 1, period: 2 },
    { subjectId: "sub_eng", day: 2, period: 1 },
    { subjectId: "sub_math", day: 3, period: 3 },
    { subjectId: "sub_thai", day: 4, period: 2 },
    { subjectId: "sub_eng", day: 5, period: 1 },
  ];
  for (const s of schedule) {
    await db
      .doc(`schedules/seed_${s.subjectId}_d${s.day}_p${s.period}`)
      .set(
        {
          classroomId: "c_m5_2",
          subjectId: s.subjectId,
          teacherId: teacherUser.uid,
          dayOfWeek: s.day,
          period: s.period,
          createdAt: FieldValue.serverTimestamp(),
        },
        { merge: true },
      );
  }
  console.log(`  · ${schedule.length} คาบเรียน`);

  // การเข้าเรียนวันนี้ (คณิตศาสตร์ นักเรียน "มา")
  console.log("\nสร้างบันทึกการเข้าเรียนตัวอย่าง:");
  const today = todayStr();
  await db.doc(`attendance/sub_math_${today}`).set(
    {
      subjectId: "sub_math",
      classroomId: "c_m5_2",
      teacherId: teacherUser.uid,
      date: today,
      records: { [studentUser.uid]: "present" },
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    },
    { merge: true },
  );
  console.log(`  · วันที่ ${today} (คณิตศาสตร์ = มาเรียน)`);

  // คะแนน (คณิตศาสตร์ เทอมปัจจุบัน = 85)
  console.log("\nสร้างคะแนนตัวอย่าง:");
  const term = currentTerm();
  await db.doc(`grades/sub_math_${term.replaceAll("/", "-")}`).set(
    {
      subjectId: "sub_math",
      classroomId: "c_m5_2",
      teacherId: teacherUser.uid,
      term,
      scores: { [studentUser.uid]: 85 },
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    },
    { merge: true },
  );
  console.log(`  · คณิตศาสตร์ เทอม ${term} = 85 คะแนน`);

  console.log("\n✅ Seed เสร็จสิ้น!\n");
  console.log("บัญชีทดลอง (รหัสผ่านทุกบัญชี: password123):");
  console.log("  • admin@school.demo    → ผู้ดูแลระบบ");
  console.log("  • teacher@school.demo  → ครู");
  console.log("  • student@school.demo  → นักเรียน (ห้อง ม.5/2)\n");
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error("\n❌ Seed ล้มเหลว:", e);
    process.exit(1);
  });
