"use client";

import { useEffect, useMemo, useState } from "react";
import { Plus, Pencil, Trash2 } from "lucide-react";
import {
  createClassroom,
  deleteClassroom,
  listClassrooms,
  updateClassroom,
} from "@/lib/data/classrooms";
import { listUsersByRole } from "@/lib/data/users";
import type { Classroom, UserProfile } from "@/lib/types";
import { Button } from "@/components/ui/Button";
import { Card, PageHeader } from "@/components/ui/Card";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Input } from "@/components/ui/Input";
import { Loader } from "@/components/ui/Loader";
import { Modal } from "@/components/ui/Modal";
import { Select } from "@/components/ui/Select";
import { Table, TBody, Td, Th, THead, Tr, EmptyRow } from "@/components/ui/Table";

interface FormState {
  name: string;
  level: string;
  room: string;
  advisorTeacherId: string;
}
const EMPTY: FormState = { name: "", level: "", room: "", advisorTeacherId: "" };

export default function AdminClassroomsPage() {
  const [classrooms, setClassrooms] = useState<Classroom[]>([]);
  const [teachers, setTeachers] = useState<UserProfile[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Classroom | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY);
  const [saving, setSaving] = useState(false);
  const [formErr, setFormErr] = useState<string | null>(null);

  const [toDelete, setToDelete] = useState<Classroom | null>(null);
  const [deleting, setDeleting] = useState(false);

  const teacherName = useMemo(() => {
    const m = new Map(teachers.map((t) => [t.uid, `${t.firstName} ${t.lastName}`]));
    return (id?: string | null) => (id ? m.get(id) ?? "—" : "—");
  }, [teachers]);

  async function refresh() {
    setLoading(true);
    setError(null);
    try {
      const [cs, students, t] = await Promise.all([
        listClassrooms(),
        listUsersByRole("student"),
        listUsersByRole("teacher"),
      ]);
      setClassrooms(cs);
      setTeachers(t);
      const c: Record<string, number> = {};
      for (const s of students) {
        if (s.classroomId) c[s.classroomId] = (c[s.classroomId] ?? 0) + 1;
      }
      setCounts(c);
    } catch (e) {
      console.error(e);
      setError("โหลดข้อมูลไม่สำเร็จ");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    refresh();
  }, []);

  function openCreate() {
    setEditing(null);
    setForm(EMPTY);
    setFormErr(null);
    setFormOpen(true);
  }

  function openEdit(c: Classroom) {
    setEditing(c);
    setForm({
      name: c.name,
      level: c.level,
      room: c.room.toString(),
      advisorTeacherId: c.advisorTeacherId ?? "",
    });
    setFormErr(null);
    setFormOpen(true);
  }

  async function submit() {
    setFormErr(null);
    if (!form.name.trim() || !form.level.trim() || !form.room) {
      setFormErr("กรุณากรอกชื่อห้อง ระดับชั้น และห้อง");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        level: form.level.trim(),
        room: Number(form.room),
        advisorTeacherId: form.advisorTeacherId || null,
      };
      if (editing) await updateClassroom(editing.id, payload);
      else await createClassroom(payload);
      setFormOpen(false);
      await refresh();
    } catch (e) {
      console.error(e);
      setFormErr("บันทึกไม่สำเร็จ กรุณาลองอีกครั้ง");
    } finally {
      setSaving(false);
    }
  }

  async function confirmDelete() {
    if (!toDelete) return;
    setDeleting(true);
    try {
      await deleteClassroom(toDelete.id);
      setToDelete(null);
      await refresh();
    } catch (e) {
      console.error(e);
      setFormErr("ลบไม่สำเร็จ");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div>
      <PageHeader
        title="จัดการห้องเรียน"
        subtitle="สร้างและจัดการห้องเรียน — การจัดนักเรียนเข้าห้องทำที่หน้าผู้ใช้"
        action={
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" /> เพิ่มห้องเรียน
          </Button>
        }
      />

      <Card>
        {loading ? (
          <Loader />
        ) : error ? (
          <p className="p-6 text-sm text-red-600">{error}</p>
        ) : (
          <Table>
            <THead>
              <Tr>
                <Th>ห้องเรียน</Th>
                <Th>ระดับชั้น</Th>
                <Th>ครูที่ปรึกษา</Th>
                <Th>จำนวนนักเรียน</Th>
                <Th className="text-right">จัดการ</Th>
              </Tr>
            </THead>
            <TBody>
              {classrooms.length === 0 ? (
                <EmptyRow colSpan={5} />
              ) : (
                classrooms.map((c) => (
                  <Tr key={c.id}>
                    <Td className="font-medium text-slate-900">{c.name}</Td>
                    <Td>{c.level}</Td>
                    <Td>{teacherName(c.advisorTeacherId)}</Td>
                    <Td>{counts[c.id] ?? 0} คน</Td>
                    <Td className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => openEdit(c)}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setToDelete(c)}
                        >
                          <Trash2 className="h-4 w-4 text-red-600" />
                        </Button>
                      </div>
                    </Td>
                  </Tr>
                ))
              )}
            </TBody>
          </Table>
        )}
      </Card>

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? "แก้ไขห้องเรียน" : "เพิ่มห้องเรียน"}
        footer={
          <>
            <Button variant="secondary" onClick={() => setFormOpen(false)}>
              ยกเลิก
            </Button>
            <Button onClick={submit} loading={saving}>
              บันทึก
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Input
            label="ชื่อห้อง"
            placeholder="เช่น ม.5/2"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
          />
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="ระดับชั้น"
              placeholder="เช่น ม.5"
              value={form.level}
              onChange={(e) => setForm({ ...form, level: e.target.value })}
            />
            <Input
              label="ห้องที่"
              type="number"
              placeholder="เช่น 2"
              value={form.room}
              onChange={(e) => setForm({ ...form, room: e.target.value })}
            />
          </div>
          <Select
            label="ครูที่ปรึกษา"
            placeholder="— ไม่ระบุ —"
            value={form.advisorTeacherId}
            onChange={(e) =>
              setForm({ ...form, advisorTeacherId: e.target.value })
            }
          >
            {teachers.map((t) => (
              <option key={t.uid} value={t.uid}>
                {t.firstName} {t.lastName}
              </option>
            ))}
          </Select>
          {formErr && (
            <div className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
              {formErr}
            </div>
          )}
        </div>
      </Modal>

      <ConfirmDialog
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        onConfirm={confirmDelete}
        title="ลบห้องเรียน"
        danger
        loading={deleting}
        confirmText="ลบ"
        message={`ต้องการลบห้อง "${toDelete?.name}" ใช่ไหม? (นักเรียนในห้องจะไม่ถูกลบ แต่จะไม่สังกัดห้องชั่วคราว)`}
      />
    </div>
  );
}
