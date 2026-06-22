"use client";

import { useEffect, useMemo, useState } from "react";
import { listAttendanceByClassroom } from "@/lib/data/attendance";
import { listSubjectsByClassroom } from "@/lib/data/subjects";
import { useAuth } from "@/lib/auth/AuthContext";
import {
  ATTENDANCE_LABEL,
  type AttendanceSession,
  type AttendanceStatus,
} from "@/lib/types";
import { Badge } from "@/components/ui/Badge";
import { Card, CardBody, CardHeader, PageHeader } from "@/components/ui/Card";
import { Loader } from "@/components/ui/Loader";
import { Table, TBody, Td, Th, THead, Tr, EmptyRow } from "@/components/ui/Table";

const STATUS_TONE: Record<AttendanceStatus, "green" | "red" | "yellow" | "blue"> =
  { present: "green", absent: "red", late: "yellow", leave: "blue" };

const ORDER: AttendanceStatus[] = ["present", "late", "leave", "absent"];

function formatDate(d: string) {
  const [y, m, day] = d.split("-").map(Number);
  return `${day}/${m}/${y}`;
}

export default function StudentAttendancePage() {
  const { profile } = useAuth();
  const [sessions, setSessions] = useState<AttendanceSession[]>([]);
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
        const [sess, subs] = await Promise.all([
          listAttendanceByClassroom(classroomId),
          listSubjectsByClassroom(classroomId),
        ]);
        if (!alive) return;
        setSessions(sess.filter((s) => s.records[uid] !== undefined));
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

  const summary = useMemo(() => {
    const c: Record<AttendanceStatus, number> = {
      present: 0,
      absent: 0,
      late: 0,
      leave: 0,
    };
    for (const s of sessions) {
      const st = s.records[uid!];
      if (st) c[st]++;
    }
    return c;
  }, [sessions, uid]);

  if (loading) return <Loader />;
  if (!classroomId)
    return (
      <p className="text-sm text-slate-500">
        คุณยังไม่ได้สังกัดห้องเรียน — กรุณาติดต่อผู้ดูแล
      </p>
    );

  return (
    <div>
      <PageHeader title="ประวัติการเข้าเรียน" />

      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {ORDER.map((st) => (
          <Card key={st}>
            <CardBody className="text-center">
              <p className="text-3xl font-bold text-slate-900">{summary[st]}</p>
              <p className="mt-1 text-sm text-slate-500">
                {ATTENDANCE_LABEL[st]}
              </p>
            </CardBody>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader title="รายละเอียดรายคาบ" />
        {error ? (
          <p className="p-6 text-sm text-red-600">{error}</p>
        ) : sessions.length === 0 ? (
          <p className="py-10 text-center text-sm text-slate-500">
            ยังไม่มีบันทึกการเข้าเรียน
          </p>
        ) : (
          <Table>
            <THead>
              <Tr>
                <Th>วันที่</Th>
                <Th>วิชา</Th>
                <Th>สถานะ</Th>
              </Tr>
            </THead>
            <TBody>
              {sessions.map((s) => (
                <Tr key={s.id}>
                  <Td>{formatDate(s.date)}</Td>
                  <Td className="font-medium text-slate-900">
                    {subjectName.get(s.subjectId) ?? "—"}
                  </Td>
                  <Td>
                    <Badge tone={STATUS_TONE[s.records[uid!]]}>
                      {ATTENDANCE_LABEL[s.records[uid!]]}
                    </Badge>
                  </Td>
                </Tr>
              ))}
            </TBody>
          </Table>
        )}
      </Card>
    </div>
  );
}
