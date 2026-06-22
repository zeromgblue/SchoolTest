"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  CalendarDays,
  CalendarX,
  ClipboardCheck,
  GraduationCap,
  TrendingUp,
} from "lucide-react";
import { listAttendanceByClassroom } from "@/lib/data/attendance";
import { listGradeSheetsByClassroom } from "@/lib/data/grades";
import { listSubjectsByClassroom } from "@/lib/data/subjects";
import { useAuth } from "@/lib/auth/AuthContext";
import type { AttendanceStatus } from "@/lib/types";
import { Card, CardBody, PageHeader } from "@/components/ui/Card";
import { Loader } from "@/components/ui/Loader";
import { StatCard } from "@/components/ui/StatCard";

function scoreToGradePoint(score: number): number {
  if (score >= 80) return 4;
  if (score >= 75) return 3.5;
  if (score >= 70) return 3;
  if (score >= 65) return 2.5;
  if (score >= 60) return 2;
  if (score >= 55) return 1.5;
  if (score >= 50) return 1;
  return 0;
}

const ACTIONS = [
  {
    href: "/student/schedule",
    label: "ตารางเรียน",
    desc: "ตารางเรียนประจำสัปดาห์",
    icon: CalendarDays,
  },
  {
    href: "/student/attendance",
    label: "ประวัติการเข้าเรียน",
    desc: "สถานะการมาเรียน",
    icon: ClipboardCheck,
  },
  {
    href: "/student/grades",
    label: "ผลการเรียน",
    desc: "คะแนนและเกรด",
    icon: GraduationCap,
  },
];

interface Stats {
  gpa: string | null;
  subjects: number;
  present: number;
  missed: number;
}

export default function StudentHome() {
  const { profile } = useAuth();
  const [stats, setStats] = useState<Stats | null>(null);

  useEffect(() => {
    const uid = profile?.uid;
    const cid = profile?.classroomId;
    if (!uid || !cid) {
      setStats({ gpa: null, subjects: 0, present: 0, missed: 0 });
      return;
    }
    (async () => {
      try {
        const [subs, sheets, sessions] = await Promise.all([
          listSubjectsByClassroom(cid),
          listGradeSheetsByClassroom(cid),
          listAttendanceByClassroom(cid),
        ]);
        const mySheets = sheets.filter((s) => s.scores[uid] !== undefined);
        const pts = mySheets.map((s) => scoreToGradePoint(s.scores[uid]));
        const gpa = pts.length
          ? (pts.reduce((a, b) => a + b, 0) / pts.length).toFixed(2)
          : null;
        const c: Record<AttendanceStatus, number> = {
          present: 0,
          absent: 0,
          late: 0,
          leave: 0,
        };
        for (const s of sessions) {
          const st = s.records[uid];
          if (st) c[st]++;
        }
        setStats({
          gpa,
          subjects: subs.length,
          present: c.present,
          missed: c.absent + c.late + c.leave,
        });
      } catch (e) {
        console.error(e);
      }
    })();
  }, [profile]);

  return (
    <div>
      <PageHeader
        title={`สวัสดี, ${profile?.firstName ?? ""}`}
        subtitle="ภาพรวมผลการเรียนของคุณ"
      />

      {stats ? (
        <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard icon={TrendingUp} label="เกรดเฉลี่ย" value={stats.gpa ?? "—"} tone="violet" />
          <StatCard icon={GraduationCap} label="รายวิชา" value={stats.subjects} tone="sky" />
          <StatCard icon={CalendarDays} label="มาเรียน" value={stats.present} tone="emerald" />
          <StatCard icon={CalendarX} label="ขาด/สาย/ลา" value={stats.missed} tone="amber" />
        </div>
      ) : (
        <Loader />
      )}

      <h3 className="mb-3 font-display text-base font-semibold text-slate-900">
        เมนู
      </h3>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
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
