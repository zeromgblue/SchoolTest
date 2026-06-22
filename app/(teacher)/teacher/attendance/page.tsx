"use client";

import { useEffect, useState } from "react";
import { Check } from "lucide-react";
import {
  getAttendanceSession,
  saveAttendanceSession,
} from "@/lib/data/attendance";
import { listSubjectsByTeacher } from "@/lib/data/subjects";
import { listStudentsByClassroom } from "@/lib/data/users";
import { useAuth } from "@/lib/auth/AuthContext";
import {
  ATTENDANCE_LABEL,
  type AttendanceStatus,
  type Subject,
  type UserProfile,
} from "@/lib/types";
import { Button } from "@/components/ui/Button";
import { Card, CardBody, CardHeader, PageHeader } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Loader } from "@/components/ui/Loader";
import { Select } from "@/components/ui/Select";
import { Table, TBody, Td, Th, THead, Tr, EmptyRow } from "@/components/ui/Table";

const STATUSES: AttendanceStatus[] = ["present", "absent", "late", "leave"];

const STATUS_ACTIVE: Record<AttendanceStatus, string> = {
  present: "bg-emerald-600 text-white",
  absent: "bg-red-600 text-white",
  late: "bg-amber-500 text-white",
  leave: "bg-sky-600 text-white",
};
const STATUS_IDLE =
  "bg-slate-100 text-slate-600 hover:bg-slate-200";

function todayStr() {
  const d = new Date();
  const local = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
}

export default function TeacherAttendancePage() {
  const { profile } = useAuth();
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [subjectId, setSubjectId] = useState("");
  const [date, setDate] = useState(todayStr());
  const [students, setStudents] = useState<UserProfile[]>([]);
  const [records, setRecords] = useState<Record<string, AttendanceStatus>>({});

  const [loadingSubjects, setLoadingSubjects] = useState(true);
  const [loadingRoster, setLoadingRoster] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  const subject = subjects.find((s) => s.id === subjectId);

  // โหลดรายวิชาของครู
  useEffect(() => {
    if (!profile) return;
    (async () => {
      try {
        const s = await listSubjectsByTeacher(profile.uid);
        setSubjects(s);
        if (s[0]) setSubjectId(s[0].id);
      } catch (e) {
        console.error(e);
        setError("โหลดรายวิชาไม่สำเร็จ");
      } finally {
        setLoadingSubjects(false);
      }
    })();
  }, [profile]);

  // โหลดรายชื่อนักเรียน + session เมื่อเปลี่ยนวิชา/วันที่
  useEffect(() => {
    if (!subject) {
      setStudents([]);
      setRecords({});
      return;
    }
    let alive = true;
    setLoadingRoster(true);
    setError(null);
    setSavedMsg(null);
    (async () => {
      try {
        const [stu, sess] = await Promise.all([
          listStudentsByClassroom(subject.classroomId),
          getAttendanceSession(subject.id, date),
        ]);
        if (!alive) return;
        setStudents(stu);
        const recs: Record<string, AttendanceStatus> = {};
        for (const st of stu) recs[st.uid] = sess?.records[st.uid] ?? "present";
        setRecords(recs);
      } catch (e) {
        console.error(e);
        if (alive) setError("โหลดรายชื่อนักเรียนไม่สำเร็จ");
      } finally {
        if (alive) setLoadingRoster(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [subjectId, date, subjects]);

  function setStatus(uid: string, status: AttendanceStatus) {
    setRecords((r) => ({ ...r, [uid]: status }));
  }

  function markAll(status: AttendanceStatus) {
    setRecords((r) => {
      const next = { ...r };
      for (const st of students) next[st.uid] = status;
      return next;
    });
  }

  async function save() {
    if (!subject) return;
    setSaving(true);
    setError(null);
    try {
      await saveAttendanceSession({
        subjectId: subject.id,
        classroomId: subject.classroomId,
        teacherId: subject.teacherId,
        date,
        records,
      });
      setSavedMsg(`บันทึกแล้วเมื่อ ${new Date().toLocaleTimeString("th-TH")}`);
    } catch (e) {
      console.error(e);
      setError("บันทึกไม่สำเร็จ กรุณาลองอีกครั้ง");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <PageHeader
        title="บันทึกการเข้าเรียน"
        subtitle="เลือกวิชาและวันที่ แล้วเช็กชื่อนักเรียน"
      />

      <Card className="mb-4">
        <CardBody>
          {loadingSubjects ? (
            <Loader />
          ) : subjects.length === 0 ? (
            <p className="text-sm text-slate-500">
              คุณยังไม่ได้รับมอบหมายรายวิชาใด — กรุณาติดต่อผู้ดูแล
            </p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
              <Select
                label="รายวิชา"
                value={subjectId}
                onChange={(e) => setSubjectId(e.target.value)}
              >
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.code} — {s.name}
                  </option>
                ))}
              </Select>
              <Input
                label="วันที่"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="sm:w-44"
              />
            </div>
          )}
        </CardBody>
      </Card>

      {subject && (
        <Card>
          <CardHeader
            title={`รายชื่อนักเรียน`}
            subtitle={`${subject.name} · ${date}`}
            action={
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => markAll("present")}
                >
                  ทั้งหมด "มา"
                </Button>
              </div>
            }
          />
          {loadingRoster ? (
            <Loader />
          ) : error ? (
            <p className="p-6 text-sm text-red-600">{error}</p>
          ) : (
            <>
              <Table>
                <THead>
                  <Tr>
                    <Th className="w-12">เลขที่</Th>
                    <Th>ชื่อ-สกุล</Th>
                    <Th>สถานะ</Th>
                  </Tr>
                </THead>
                <TBody>
                  {students.length === 0 ? (
                    <EmptyRow colSpan={3}>
                      ห้องนี้ยังไม่มีนักเรียน
                    </EmptyRow>
                  ) : (
                    students.map((st) => (
                      <Tr key={st.uid}>
                        <Td>{st.studentNumber ?? "—"}</Td>
                        <Td className="font-medium text-slate-900">
                          {st.firstName} {st.lastName}
                        </Td>
                        <Td>
                          <div className="flex flex-wrap gap-1">
                            {STATUSES.map((s) => {
                              const active = records[st.uid] === s;
                              return (
                                <button
                                  key={s}
                                  type="button"
                                  onClick={() => setStatus(st.uid, s)}
                                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition ${
                                    active ? STATUS_ACTIVE[s] : STATUS_IDLE
                                  }`}
                                >
                                  {ATTENDANCE_LABEL[s]}
                                </button>
                              );
                            })}
                          </div>
                        </Td>
                      </Tr>
                    ))
                  )}
                </TBody>
              </Table>

              {students.length > 0 && (
                <div className="flex flex-wrap items-center gap-3 border-t border-slate-100 px-5 py-4">
                  <Button onClick={save} loading={saving}>
                    <Check className="h-4 w-4" /> บันทึกการเข้าเรียน
                  </Button>
                  {savedMsg && (
                    <span className="text-sm text-emerald-600">{savedMsg}</span>
                  )}
                  {error && (
                    <span className="text-sm text-red-600">{error}</span>
                  )}
                </div>
              )}
            </>
          )}
        </Card>
      )}
    </div>
  );
}
