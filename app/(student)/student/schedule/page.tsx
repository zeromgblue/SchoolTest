"use client";

import { useEffect, useMemo, useState } from "react";
import { getClassroom } from "@/lib/data/classrooms";
import { listScheduleByClassroom } from "@/lib/data/schedules";
import { listSubjectsByClassroom } from "@/lib/data/subjects";
import { useAuth } from "@/lib/auth/AuthContext";
import { DAY_LABEL, type ScheduleSlot } from "@/lib/types";
import { Card, CardBody, PageHeader } from "@/components/ui/Card";
import { Loader } from "@/components/ui/Loader";

const DAYS = [1, 2, 3, 4, 5];
const PERIODS = [1, 2, 3, 4, 5, 6, 7, 8];

export default function StudentSchedulePage() {
  const { profile } = useAuth();
  const [slots, setSlots] = useState<ScheduleSlot[]>([]);
  const [subjectName, setSubjectName] = useState<Map<string, string>>(new Map());
  const [className, setClassName] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const classroomId = profile?.classroomId;

  useEffect(() => {
    if (!classroomId) {
      setLoading(false);
      return;
    }
    let alive = true;
    (async () => {
      try {
        const [sl, subs, cls] = await Promise.all([
          listScheduleByClassroom(classroomId),
          listSubjectsByClassroom(classroomId),
          getClassroom(classroomId),
        ]);
        if (!alive) return;
        setSlots(sl);
        setSubjectName(new Map(subs.map((s) => [s.id, s.name])));
        setClassName(cls?.name ?? "");
      } catch (e) {
        console.error(e);
        if (alive) setError("โหลดตารางเรียนไม่สำเร็จ");
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [classroomId]);

  const slotMap = useMemo(() => {
    const m = new Map<string, ScheduleSlot>();
    for (const s of slots) m.set(`${s.dayOfWeek}-${s.period}`, s);
    return m;
  }, [slots]);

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
        title="ตารางเรียน"
        subtitle={className ? `ห้อง ${className}` : undefined}
      />
      <Card>
        <CardBody>
          {error ? (
            <p className="text-sm text-red-600">{error}</p>
          ) : slots.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">
              ยังไม่มีตารางเรียนสำหรับห้องนี้
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full border-separate border-spacing-1 text-sm">
                <thead>
                  <tr>
                    <th className="w-12 px-2 py-2 text-left text-xs font-semibold uppercase text-slate-500">
                      คาบ
                    </th>
                    {DAYS.map((d) => (
                      <th
                        key={d}
                        className="min-w-[8rem] px-2 py-2 text-left text-xs font-semibold uppercase text-slate-500"
                      >
                        {DAY_LABEL[d]}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {PERIODS.map((p) => (
                    <tr key={p}>
                      <td className="px-2 py-1 text-center font-medium text-slate-400">
                        {p}
                      </td>
                      {DAYS.map((d) => {
                        const slot = slotMap.get(`${d}-${p}`);
                        return (
                          <td key={d} className="p-0">
                            {slot ? (
                              <div className="rounded-md bg-violet-50 px-2 py-1.5 text-xs font-medium text-violet-900 ring-1 ring-violet-100">
                                {subjectName.get(slot.subjectId) ?? "—"}
                              </div>
                            ) : (
                              <div className="h-[2.25rem] rounded-md border border-dashed border-slate-100" />
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardBody>
      </Card>
    </div>
  );
}
