"use client";

import { useEffect, useState } from "react";
import { Check } from "lucide-react";
import { getGradeSheet, saveGradeSheet } from "@/lib/data/grades";
import { listSubjectsByTeacher } from "@/lib/data/subjects";
import { listStudentsByClassroom } from "@/lib/data/users";
import { useAuth } from "@/lib/auth/AuthContext";
import type { Subject, UserProfile } from "@/lib/types";
import { Button } from "@/components/ui/Button";
import { Card, CardBody, CardHeader, PageHeader } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Loader } from "@/components/ui/Loader";
import { Select } from "@/components/ui/Select";
import { Table, TBody, Td, Th, THead, Tr, EmptyRow } from "@/components/ui/Table";

/** เทอมเริ่มต้นตามวันที่ปัจจุบัน (เทอม 1 = พ.ค.–ก.ย.) */
function defaultTerm() {
  const d = new Date();
  const be = d.getFullYear() + 543;
  const semester = d.getMonth() >= 4 && d.getMonth() <= 8 ? 1 : 2;
  return `${be}/${semester}`;
}

export default function TeacherGradesPage() {
  const { profile } = useAuth();
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [subjectId, setSubjectId] = useState("");
  const [term, setTerm] = useState(defaultTerm());
  const [students, setStudents] = useState<UserProfile[]>([]);
  const [scores, setScores] = useState<Record<string, string>>({});

  const [loadingSubjects, setLoadingSubjects] = useState(true);
  const [loadingRoster, setLoadingRoster] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  const subject = subjects.find((s) => s.id === subjectId);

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

  useEffect(() => {
    if (!subject) {
      setStudents([]);
      setScores({});
      return;
    }
    let alive = true;
    setLoadingRoster(true);
    setError(null);
    setSavedMsg(null);
    (async () => {
      try {
        const [stu, sheet] = await Promise.all([
          listStudentsByClassroom(subject.classroomId),
          getGradeSheet(subject.id, term),
        ]);
        if (!alive) return;
        setStudents(stu);
        const sc: Record<string, string> = {};
        for (const st of stu) {
          const v = sheet?.scores[st.uid];
          sc[st.uid] = v !== undefined && v !== null ? v.toString() : "";
        }
        setScores(sc);
      } catch (e) {
        console.error(e);
        if (alive) setError("โหลดคะแนนไม่สำเร็จ");
      } finally {
        if (alive) setLoadingRoster(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [subjectId, term, subjects]);

  async function save() {
    if (!subject) return;
    setSaving(true);
    setError(null);
    try {
      const numeric: Record<string, number> = {};
      for (const st of students) {
        const raw = scores[st.uid];
        if (raw === undefined || raw === "") continue;
        const n = Number(raw);
        if (!Number.isNaN(n)) numeric[st.uid] = n;
      }
      await saveGradeSheet({
        subjectId: subject.id,
        classroomId: subject.classroomId,
        teacherId: subject.teacherId,
        term,
        scores: numeric,
      });
      setSavedMsg(`บันทึกแล้วเมื่อ ${new Date().toLocaleTimeString("th-TH")}`);
    } catch (e) {
      console.error(e);
      setError("บันทึกไม่สำเร็จ กรุณาลองอีกครั้ง");
    } finally {
      setSaving(false);
    }
  }

  const avg = (() => {
    const vals = students
      .map((st) => Number(scores[st.uid]))
      .filter((n) => !Number.isNaN(n));
    if (vals.length === 0) return null;
    return (vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(1);
  })();

  return (
    <div>
      <PageHeader
        title="บันทึกคะแนน"
        subtitle="เลือกวิชาและภาคเรียน แล้วใส่คะแนนนักเรียน"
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
                label="ภาคเรียน"
                value={term}
                onChange={(e) => setTerm(e.target.value)}
                placeholder="2569/1"
                className="sm:w-32"
              />
            </div>
          )}
        </CardBody>
      </Card>

      {subject && (
        <Card>
          <CardHeader
            title="คะแนนนักเรียน"
            subtitle={`${subject.name} · เทอม ${term}${
              avg ? ` · เฉลี่ย ${avg}` : ""
            }`}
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
                    <Th className="w-40">คะแนน</Th>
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
                          <input
                            type="number"
                            value={scores[st.uid] ?? ""}
                            onChange={(e) =>
                              setScores((s) => ({
                                ...s,
                                [st.uid]: e.target.value,
                              }))
                            }
                            placeholder="—"
                            className="w-28 rounded-md border-0 px-3 py-1.5 text-sm ring-1 ring-inset ring-slate-300 focus:ring-2 focus:ring-violet-600"
                          />
                        </Td>
                      </Tr>
                    ))
                  )}
                </TBody>
              </Table>

              {students.length > 0 && (
                <div className="flex flex-wrap items-center gap-3 border-t border-slate-100 px-5 py-4">
                  <Button onClick={save} loading={saving}>
                    <Check className="h-4 w-4" /> บันทึกคะแนน
                  </Button>
                  {savedMsg && (
                    <span className="text-sm text-emerald-600">{savedMsg}</span>
                  )}
                  {error && <span className="text-sm text-red-600">{error}</span>}
                </div>
              )}
            </>
          )}
        </Card>
      )}
    </div>
  );
}
