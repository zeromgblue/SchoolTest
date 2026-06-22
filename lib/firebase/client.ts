"use client";

import { getApps, getApp, initializeApp, type FirebaseApp } from "firebase/app";
import { getAuth, type Auth } from "firebase/auth";
import { getFirestore, type Firestore } from "firebase/firestore";
import { firebaseConfig } from "./config";

// ป้องกันการ initialize ซ้ำในระหว่าง Hot Module Reload
const app: FirebaseApp = getApps().length
  ? getApp()
  : initializeApp(firebaseConfig);

// สร้าง Firebase Auth/Firestore instance เฉพาะใน browser เท่านั้น
// เพราะ (1) Firebase Auth อ้างอิง browser API และ (2) ในขณะ `next build`
// ทำ prerender ฝั่ง server ซึ่งยังไม่มี config ที่ถูกต้อง การเรียก getAuth
// จะโยน auth/invalid-api-key — ส่วนการใช้งานจริงทั้งหมดอยู่ใน useEffect/event
// handler ที่ไม่ทำงานตอน prerender อยู่แล้ว
const isBrowser = typeof window !== "undefined";

export const auth: Auth = isBrowser ? getAuth(app) : (null as unknown as Auth);
export const db: Firestore = isBrowser
  ? getFirestore(app)
  : (null as unknown as Firestore);

export default app;
