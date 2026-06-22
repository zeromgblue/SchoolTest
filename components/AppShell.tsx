"use client";

import { useState, type ComponentType, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  CalendarDays,
  ClipboardCheck,
  GraduationCap,
  Users,
  DoorOpen,
  BookOpen,
  LogOut,
  Menu,
  X,
  School,
} from "lucide-react";
import { useAuth } from "@/lib/auth/AuthContext";
import { ROLE_LABEL, type Role } from "@/lib/types";

type IconType = ComponentType<{ className?: string }>;
interface NavItem {
  href: string;
  label: string;
  icon: IconType;
}

const NAV: Record<Role, NavItem[]> = {
  student: [
    { href: "/student", label: "แดชบอร์ด", icon: LayoutDashboard },
    { href: "/student/schedule", label: "ตารางเรียน", icon: CalendarDays },
    {
      href: "/student/attendance",
      label: "ประวัติการเข้าเรียน",
      icon: ClipboardCheck,
    },
    { href: "/student/grades", label: "ผลการเรียน", icon: GraduationCap },
  ],
  teacher: [
    { href: "/teacher", label: "แดชบอร์ด", icon: LayoutDashboard },
    {
      href: "/teacher/attendance",
      label: "บันทึกการเข้าเรียน",
      icon: ClipboardCheck,
    },
    { href: "/teacher/grades", label: "คะแนน", icon: GraduationCap },
  ],
  admin: [
    { href: "/admin", label: "แดชบอร์ด", icon: LayoutDashboard },
    { href: "/admin/users", label: "ผู้ใช้", icon: Users },
    { href: "/admin/classrooms", label: "ห้องเรียน", icon: DoorOpen },
    { href: "/admin/subjects", label: "รายวิชา", icon: BookOpen },
    { href: "/admin/schedule", label: "ตารางเรียน", icon: CalendarDays },
  ],
};

export function AppShell({
  role,
  children,
}: {
  role: Role;
  children: ReactNode;
}) {
  const { profile, signOut } = useAuth();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const items = NAV[role];

  const isActive = (href: string) =>
    href === `/${role}` ? pathname === href : pathname.startsWith(href);

  const pageTitle =
    items.find((i) => isActive(i.href))?.label ?? "แดชบอร์ด";
  const initials = `${profile?.firstName?.[0] ?? ""}${
    profile?.lastName?.[0] ?? ""
  }`;

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Sidebar — กว้างขึ้น เมนูใหญ่ขึ้น */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-72 transform flex-col border-r border-slate-200 bg-white transition-transform duration-200 md:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-16 items-center gap-3 border-b border-slate-100 px-5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-600 text-white">
            <School className="h-5 w-5" />
          </div>
          <div className="leading-tight">
            <p className="font-display text-base font-semibold text-slate-900">
              ระบบโรงเรียน
            </p>
            <p className="text-xs text-slate-400">{ROLE_LABEL[role]}</p>
          </div>
          <button
            className="ml-auto rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 md:hidden"
            onClick={() => setOpen(false)}
            aria-label="ปิดเมนู"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4">
          <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            เมนูหลัก
          </p>
          <div className="space-y-1">
            {items.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className={`flex items-center gap-3.5 rounded-lg px-3 py-3 text-[15px] font-medium transition-colors ${
                    active
                      ? "bg-violet-600 text-white"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  }`}
                >
                  <Icon
                    className={`h-6 w-6 shrink-0 ${active ? "text-white" : "text-slate-400"}`}
                  />
                  {item.label}
                </Link>
              );
            })}
          </div>
        </nav>

        <div className="border-t border-slate-100 p-3">
          <div className="mb-1 flex items-center gap-3 rounded-lg bg-slate-50 px-3 py-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-violet-600 text-sm font-semibold text-white">
              {initials || "?"}
            </div>
            <div className="min-w-0 leading-tight">
              <p className="truncate text-sm font-medium text-slate-800">
                {profile?.firstName} {profile?.lastName}
              </p>
              <p className="truncate text-xs text-slate-400">
                {profile?.email}
              </p>
            </div>
          </div>
          <button
            onClick={() => signOut()}
            className="flex w-full items-center gap-3.5 rounded-lg px-3 py-3 text-[15px] font-medium text-rose-600 transition-colors hover:bg-rose-50"
          >
            <LogOut className="h-6 w-6" />
            ออกจากระบบ
          </button>
        </div>
      </aside>

      {/* Overlay สำหรับมือถือ */}
      {open && (
        <div
          className="fixed inset-0 z-30 animate-fade-in bg-slate-900/30 md:hidden"
          onClick={() => setOpen(false)}
          aria-hidden
        />
      )}

      {/* Main */}
      <div className="md:pl-72">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-slate-200 bg-white px-4 md:px-8">
          <button
            className="rounded-lg p-2 text-slate-600 transition hover:bg-slate-100 md:hidden"
            onClick={() => setOpen(true)}
            aria-label="เปิดเมนู"
          >
            <Menu className="h-5 w-5" />
          </button>
          <h2 className="truncate font-display text-lg font-semibold text-slate-900">
            {pageTitle}
          </h2>
          <div className="ml-auto flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-violet-100 text-sm font-semibold text-violet-700">
              {initials || "?"}
            </div>
            <div className="hidden leading-tight sm:block">
              <p className="text-sm font-medium text-slate-800">
                {profile?.firstName} {profile?.lastName}
              </p>
              <p className="text-xs text-slate-400">{ROLE_LABEL[role]}</p>
            </div>
          </div>
        </header>
        <main className="mx-auto max-w-7xl px-4 py-6 md:px-8 md:py-8">
          <div key={pathname} className="animate-fade-in">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
