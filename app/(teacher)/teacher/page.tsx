"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  ClipboardCheck,
  DoorOpen,
  GraduationCap,
} from "lucide-react";
import { listSubjectsByTeacher } from "@/lib/data/subjects";
import { listStudentsByClassroom } from "@/lib/data/users";
import { useAuth } from "@/lib/auth/AuthContext";
import { Card, CardBody, PageHeader } from "@/components/ui/Card";
import { Loader } from "@/components/ui/Loader";
import { StatCard } from "@/components/ui/StatCard";

const ACTIONS = [
  {
    href: "/teacher/attendance",
    label: "บันทึกการเข้าเรียน",
    desc: "เช็กชื่อนักเรียนรายคาบ",
    icon: ClipboardCheck,
  },
  {
    href: "/teacher/grades",
    label: "บันทึกคะแนน",
    desc: "ใส่คะแนนนักเรียนรายวิชา",
    icon: GraduationCap,
  },
];

interface Stats {
  subjects: number;
  classrooms: number;
  students: number;
}

export default function TeacherHome() {
  const { profile } = useAuth();
  const [stats, setStats] = useState<Stats | null>(null);

  useEffect(() => {
    if (!profile) return;
    (async () => {
      try {
        const subjects = await listSubjectsByTeacher(profile.uid);
        const classroomIds = Array.from(
          new Set(subjects.map((s) => s.classroomId)),
        );
        const rosters = await Promise.all(
          classroomIds.map((id) => listStudentsByClassroom(id)),
        );
        const students = new Set<string>();
        for (const r of rosters) for (const s of r) students.add(s.uid);
        setStats({
          subjects: subjects.length,
          classrooms: classroomIds.length,
          students: students.size,
        });
      } catch (e) {
        console.error(e);
      }
    })();
  }, [profile]);

  return (
    <div>
      <PageHeader
        title={`สวัสดี, อ.${profile?.lastName ?? ""}`}
        subtitle="ภาพรวมการสอน"
      />

      {stats ? (
        <div className="mb-8 grid gap-4 sm:grid-cols-3">
          <StatCard icon={BookOpen} label="วิชาที่สอน" value={stats.subjects} tone="violet" />
          <StatCard icon={DoorOpen} label="ห้องเรียน" value={stats.classrooms} tone="sky" />
          <StatCard icon={GraduationCap} label="นักเรียนรวม" value={stats.students} tone="emerald" />
        </div>
      ) : (
        <Loader />
      )}

      <h3 className="mb-3 font-display text-base font-semibold text-slate-900">
        จัดการ
      </h3>
      <div className="grid gap-4 sm:grid-cols-2">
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
