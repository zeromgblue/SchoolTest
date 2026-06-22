"use client";

import { useEffect, useMemo, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { listClassrooms } from "@/lib/data/classrooms";
import {
  createScheduleSlot,
  deleteScheduleSlot,
  listScheduleByClassroom,
} from "@/lib/data/schedules";
import { listSubjectsByClassroom } from "@/lib/data/subjects";
import { DAY_LABEL, type Classroom, type ScheduleSlot, type Subject } from "@/lib/types";
import { Button } from "@/components/ui/Button";
import { Card, CardBody, PageHeader } from "@/components/ui/Card";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Loader } from "@/components/ui/Loader";
import { Modal } from "@/components/ui/Modal";
import { Select } from "@/components/ui/Select";

const DAYS = [1, 2, 3, 4, 5]; // จันทร์–ศุกร์
const PERIODS = [1, 2, 3, 4, 5, 6, 7, 8];

export default function AdminSchedulePage() {
  const [classrooms, setClassrooms] = useState<Classroom[]>([]);
  const [classroomId, setClassroomId] = useState("");
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [slots, setSlots] = useState<ScheduleSlot[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [addCell, setAddCell] = useState<{ day: number; period: number } | null>(null);
  const [pickSubjectId, setPickSubjectId] = useState("");
  const [saving, setSaving] = useState(false);
  const [toDelete, setToDelete] = useState<ScheduleSlot | null>(null);
  const [deleting, setDeleting] = useState(false);

  // โหลดรายการห้องครั้งเดียว
  useEffect(() => {
    (async () => {
      try {
        const c = await listClassrooms();
        setClassrooms(c);
        if (c[0]) setClassroomId(c[0].id);
      } catch (e) {
        console.error(e);
        setError("โหลดรายการห้องเรียนไม่สำเร็จ");
      }
    })();
  }, []);

  async function reloadSlots() {
    if (!classroomId) return;
    const sl = await listScheduleByClassroom(classroomId);
    setSlots(sl);
  }

  // โหลดวิชา + ตารางเมื่อเปลี่ยนห้อง
  useEffect(() => {
    if (!classroomId) return;
    let alive = true;
    setLoading(true);
    (async () => {
      try {
        const [s, sl] = await Promise.all([
          listSubjectsByClassroom(classroomId),
          listScheduleByClassroom(classroomId),
        ]);
        if (!alive) return;
        setSubjects(s);
        setSlots(sl);
        setError(null);
      } catch (e) {
        console.error(e);
        setError("โหลดตารางเรียนไม่สำเร็จ");
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [classroomId]);

  const subjectName = useMemo(() => {
    const m = new Map(subjects.map((s) => [s.id, s.name]));
    return (id?: string) => (id ? m.get(id) ?? "—" : "—");
  }, [subjects]);

  const slotMap = useMemo(() => {
    const m = new Map<string, ScheduleSlot>();
    for (const s of slots) m.set(`${s.dayOfWeek}-${s.period}`, s);
    return m;
  }, [slots]);

  function openAdd(day: number, period: number) {
    setPickSubjectId("");
    setAddCell({ day, period });
  }

  async function confirmAdd() {
    if (!addCell || !pickSubjectId) return;
    const subj = subjects.find((s) => s.id === pickSubjectId);
    if (!subj) return;
    setSaving(true);
    try {
      await createScheduleSlot({
        classroomId,
        subjectId: subj.id,
        teacherId: subj.teacherId,
        dayOfWeek: addCell.day,
        period: addCell.period,
      });
      setAddCell(null);
      await reloadSlots();
    } catch (e) {
      console.error(e);
    } finally {
      setSaving(false);
    }
  }

  async function confirmDelete() {
    if (!toDelete) return;
    setDeleting(true);
    try {
      await deleteScheduleSlot(toDelete.id);
      setToDelete(null);
      await reloadSlots();
    } catch (e) {
      console.error(e);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div>
      <PageHeader
        title="จัดตารางเรียน"
        subtitle="คลิกช่องว่างเพื่อเพิ่มคาบเรียน — คาบเรียนดึงครูจากรายวิชาที่กำหนดไว้"
      />

      <Card className="mb-4 p-4">
        <Select
          className="max-w-xs"
          label="ห้องเรียน"
          value={classroomId}
          onChange={(e) => setClassroomId(e.target.value)}
        >
          {classrooms.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </Select>
      </Card>

      <Card>
        <CardBody>
          {loading ? (
            <Loader />
          ) : error ? (
            <p className="text-sm text-red-600">{error}</p>
          ) : subjects.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">
              ห้องนี้ยังไม่มีรายวิชา — กรุณาเพิ่มวิชาในหน้ารายวิชาก่อน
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
                        if (slot) {
                          return (
                            <td key={d} className="p-0">
                              <div className="flex items-start justify-between gap-1 rounded-md bg-violet-50 px-2 py-1.5 ring-1 ring-violet-100">
                                <span className="text-xs font-medium text-violet-900">
                                  {subjectName(slot.subjectId)}
                                </span>
                                <button
                                  onClick={() => setToDelete(slot)}
                                  className="text-red-400 hover:text-red-600"
                                  aria-label="ลบคาบเรียน"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </td>
                          );
                        }
                        return (
                          <td key={d} className="p-0">
                            <button
                              onClick={() => openAdd(d, p)}
                              className="flex h-[2.25rem] w-full items-center justify-center rounded-md border border-dashed border-slate-200 text-slate-300 transition hover:border-violet-300 hover:text-violet-500"
                              aria-label={`เพิ่มคาบที่ ${p} วัน${DAY_LABEL[d]}`}
                            >
                              <Plus className="h-4 w-4" />
                            </button>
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

      <Modal
        open={!!addCell}
        onClose={() => setAddCell(null)}
        title={
          addCell
            ? `เพิ่มคาบที่ ${addCell.period} วัน${DAY_LABEL[addCell.day]}`
            : ""
        }
        footer={
          <>
            <Button variant="secondary" onClick={() => setAddCell(null)}>
              ยกเลิก
            </Button>
            <Button onClick={confirmAdd} loading={saving} disabled={!pickSubjectId}>
              เพิ่ม
            </Button>
          </>
        }
      >
        <Select
          label="รายวิชา"
          placeholder="— เลือกวิชา —"
          value={pickSubjectId}
          onChange={(e) => setPickSubjectId(e.target.value)}
        >
          {subjects.map((s) => (
            <option key={s.id} value={s.id}>
              {s.code} — {s.name}
            </option>
          ))}
        </Select>
      </Modal>

      <ConfirmDialog
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        onConfirm={confirmDelete}
        title="ลบคาบเรียน"
        danger
        loading={deleting}
        confirmText="ลบ"
        message="ต้องการลบคาบเรียนนี้ออกจากตารางใช่ไหม?"
      />
    </div>
  );
}
