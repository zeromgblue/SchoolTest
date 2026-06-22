"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth/AuthContext";
import type { Role } from "@/lib/types";
import { Loader } from "@/components/ui/Loader";
import { AppShell } from "@/components/AppShell";

/**
 * ตัวป้องกันเส้นทางตามบทบาท ใช้ใน layout ของแต่ละ role
 * - loading → โชว์ Loader อย่างเดียว (ห้ามตัดสินใจ redirect ตอนนี้)
 * - ยังไม่ล็อกอิน → ไป /login
 * - บทบาทไม่ตรง → ไปยังหน้าหลักของบทบาทตัวเอง
 */
export function ProtectedShell({
  role,
  children,
}: {
  role: Role;
  children: ReactNode;
}) {
  const { state } = useAuth();
  const router = useRouter();

  const redirect =
    state.status === "anonymous"
      ? "/login"
      : state.status === "authenticated" && state.profile.role !== role
        ? `/${state.profile.role}`
        : null;

  useEffect(() => {
    if (redirect) router.replace(redirect);
  }, [redirect, router]);

  if (state.status !== "authenticated" || redirect) {
    return <Loader fullScreen />;
  }

  return <AppShell role={role}>{children}</AppShell>;
}
