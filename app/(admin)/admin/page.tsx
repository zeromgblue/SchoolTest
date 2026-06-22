"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  CalendarDays,
  DoorOpen,
  GraduationCap,
  UserCog,
  Users,
} from "lucide-react";
import { listClassrooms } from "@/lib/data/classrooms";
import { listSubjects } from "@/lib/data/subjects";
import { listUsers } from "@/lib/data/users";
import { useAuth } from "@/lib/auth/AuthContext";
import { Card, CardBody, PageHeader } from "@/components/ui/Card";
import { Loader } from "@/components/ui/Loader";
import { StatCard } from "@/components/ui/StatCard";

const ACTIONS = [
  {
    href: "/admin/users",
    label: "จัดการผู้ใช้",
    desc: "นักเรียนและครู",
    icon: Users,
  },
  {
    href: "/admin/classrooms",
    label: "จัดการห้องเรียน",
    desc: "สร้างห้อง จัดนักเรียน",
    icon: DoorOpen,
  },
  {
    href: "/admin/subjects",
    label: "จัดการรายวิชา",
    desc: "วิชาและครูประจำวิชา",
    icon: BookOpen,
  },
  {
    href: "/admin/schedule",
    label: "จัดตารางเรียน",
    desc: "จัดคาบเรียนรายห้อง",
    icon: CalendarDays,
  },
];

interface Stats {
  students: number;
  teachers: number;
  classrooms: number;
  subjects: number;
}

export default function AdminHome() {
  const { profile } = useAuth();
  const [stats, setStats] = useState<Stats | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const [users, classrooms, subjects] = await Promise.all([
          listUsers(),
          listClassrooms(),
          listSubjects(),
        ]);
        setStats({
          students: users.filter((u) => u.role === "student").length,
          teachers: users.filter((u) => u.role === "teacher").length,
          classrooms: classrooms.length,
          subjects: subjects.length,
        });
      } catch (e) {
        console.error(e);
      }
    })();
  }, []);

  return (
    <div>
      <PageHeader
        title={`สวัสดี, ${profile?.firstName ?? "ผู้ดูแล"}`}
        subtitle="ภาพรวมระบบโรงเรียน"
      />

      {stats ? (
        <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard icon={GraduationCap} label="นักเรียน" value={stats.students} tone="violet" />
          <StatCard icon={UserCog} label="ครู" value={stats.teachers} tone="sky" />
          <StatCard icon={DoorOpen} label="ห้องเรียน" value={stats.classrooms} tone="emerald" />
          <StatCard icon={BookOpen} label="รายวิชา" value={stats.subjects} tone="amber" />
        </div>
      ) : (
        <Loader />
      )}

      <h3 className="mb-3 font-display text-base font-semibold text-slate-900">
        จัดการ
      </h3>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {ACTIONS.map((c) => {
          const Icon = c.icon;
          return (
            <Link key={c.href} href={c.href} className="group">
              <Card className="h-full transition group-hover:shadow-md">
                <CardBody className="flex items-center gap-4">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-violet-50 text-violet-600">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-900">{c.label}</p>
                    <p className="text-sm text-slate-500">{c.desc}</p>
                  </div>
                </CardBody>
              </Card>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
