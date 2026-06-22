"use client";

import { useEffect, useMemo, useState } from "react";
import { listGradeSheetsByClassroom } from "@/lib/data/grades";
import { listSubjectsByClassroom } from "@/lib/data/subjects";
import { useAuth } from "@/lib/auth/AuthContext";
import type { GradeSheet } from "@/lib/types";
import { Badge } from "@/components/ui/Badge";
import { Card, CardBody, CardHeader, PageHeader } from "@/components/ui/Card";
import { Loader } from "@/components/ui/Loader";
import { Table, TBody, Td, Th, THead, Tr } from "@/components/ui/Table";

/** แปลงคะแนนเป็นเกรด (มาตรฐานทั่วไป) */
function scoreToGrade(score: number): string {
  if (score >= 80) return "4";
  if (score >= 75) return "3.5";
  if (score >= 70) return "3";
  if (score >= 65) return "2.5";
  if (score >= 60) return "2";
  if (score >= 55) return "1.5";
  if (score >= 50) return "1";
  return "0";
}

function gradeTone(grade: string): "green" | "yellow" | "red" {
  const n = Number(grade);
  if (n >= 3) return "green";
  if (n >= 2) return "yellow";
  return "red";
}

export default function StudentGradesPage() {
  const { profile } = useAuth();
  const [sheets, setSheets] = useState<GradeSheet[]>([]);
  const [subjectName, setSubjectName] = useState<Map<string, string>>(new Map());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const uid = profile?.uid;
  const classroomId = profile?.classroomId;

  useEffect(() => {
    if (!classroomId || !uid) {
      setLoading(false);
      return;
    }
    let alive = true;
    (async () => {
      try {
        const [sh, subs] = await Promise.all([
          listGradeSheetsByClassroom(classroomId),
          listSubjectsByClassroom(classroomId),
        ]);
        if (!alive) return;
        setSheets(sh.filter((s) => s.scores[uid] !== undefined));
        setSubjectName(new Map(subs.map((s) => [s.id, s.name])));
      } catch (e) {
        console.error(e);
        if (alive) setError("โหลดข้อมูลไม่สำเร็จ");
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [classroomId, uid]);

  const gpa = useMemo(() => {
    if (sheets.length === 0) return null;
    const pts = sheets.map((s) => Number(scoreToGrade(s.scores[uid!])));
    return (pts.reduce((a, b) => a + b, 0) / pts.length).toFixed(2);
  }, [sheets, uid]);

  if (loading) return <Loader />;
  if (!classroomId)
    return (
      <p className="text-sm text-slate-500">
        คุณยังไม่ได้สังกัดห้องเรียน — กรุณาติดต่อผู้ดูแล
      </p>
    );

  return (
    <div>
      <PageHeader
        title="ผลการเรียน"
        action={
          gpa ? (
            <div className="rounded-xl bg-violet-600 px-5 py-3 text-center text-white shadow-sm">
              <p className="text-xs uppercase tracking-wide text-violet-100">
                เกรดเฉลี่ย
              </p>
              <p className="text-3xl font-bold">{gpa}</p>
            </div>
          ) : undefined
        }
      />

      <Card>
        <CardHeader title="คะแนนและเกรดรายวิชา" />
        {error ? (
          <p className="p-6 text-sm text-red-600">{error}</p>
        ) : sheets.length === 0 ? (
          <p className="py-10 text-center text-sm text-slate-500">
            ยังไม่มีคะแนนของคุณในระบบ
          </p>
        ) : (
          <Table>
            <THead>
              <Tr>
                <Th>วิชา</Th>
                <Th>ภาคเรียน</Th>
                <Th>คะแนน</Th>
                <Th>เกรด</Th>
              </Tr>
            </THead>
            <TBody>
              {sheets.map((s) => {
                const score = s.scores[uid!];
                const grade = scoreToGrade(score);
                return (
                  <Tr key={s.id}>
                    <Td className="font-medium text-slate-900">
                      {subjectName.get(s.subjectId) ?? "—"}
                    </Td>
                    <Td>{s.term}</Td>
                    <Td className="font-mono">{score}</Td>
                    <Td>
                      <Badge tone={gradeTone(grade)}>{grade}</Badge>
                    </Td>
                  </Tr>
                );
              })}
            </TBody>
          </Table>
        )}
      </Card>
    </div>
  );
}
