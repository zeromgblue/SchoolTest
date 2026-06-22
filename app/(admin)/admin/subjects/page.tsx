"use client";

import { useEffect, useMemo, useState } from "react";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { listClassrooms } from "@/lib/data/classrooms";
import {
  createSubject,
  deleteSubject,
  listSubjects,
  updateSubject,
} from "@/lib/data/subjects";
import { listUsersByRole } from "@/lib/data/users";
import type { Classroom, Subject, UserProfile } from "@/lib/types";
import { Button } from "@/components/ui/Button";
import { Card, PageHeader } from "@/components/ui/Card";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Input } from "@/components/ui/Input";
import { Loader } from "@/components/ui/Loader";
import { Modal } from "@/components/ui/Modal";
import { Select } from "@/components/ui/Select";
import { Table, TBody, Td, Th, THead, Tr, EmptyRow } from "@/components/ui/Table";

interface FormState {
  code: string;
  name: string;
  classroomId: string;
  teacherId: string;
  credit: string;
}
const EMPTY: FormState = {
  code: "",
  name: "",
  classroomId: "",
  teacherId: "",
  credit: "1",
};

export default function AdminSubjectsPage() {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [classrooms, setClassrooms] = useState<Classroom[]>([]);
  const [teachers, setTeachers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Subject | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY);
  const [saving, setSaving] = useState(false);
  const [formErr, setFormErr] = useState<string | null>(null);

  const [toDelete, setToDelete] = useState<Subject | null>(null);
  const [deleting, setDeleting] = useState(false);

  const lookup = useMemo(() => {
    const cm = new Map(classrooms.map((c) => [c.id, c.name]));
    const tm = new Map(
      teachers.map((t) => [t.uid, `${t.firstName} ${t.lastName}`]),
    );
    return {
      classroom: (id?: string) => (id ? cm.get(id) ?? "—" : "—"),
      teacher: (id?: string) => (id ? tm.get(id) ?? "—" : "—"),
    };
  }, [classrooms, teachers]);

  async function refresh() {
    setLoading(true);
    setError(null);
    try {
      const [s, c, t] = await Promise.all([
        listSubjects(),
        listClassrooms(),
        listUsersByRole("teacher"),
      ]);
      setSubjects(s);
      setClassrooms(c);
      setTeachers(t);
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

  function openEdit(s: Subject) {
    setEditing(s);
    setForm({
      code: s.code,
      name: s.name,
      classroomId: s.classroomId,
      teacherId: s.teacherId,
      credit: (s.credit ?? 1).toString(),
    });
    setFormErr(null);
    setFormOpen(true);
  }

  async function submit() {
    setFormErr(null);
    if (!form.code.trim() || !form.name.trim() || !form.classroomId || !form.teacherId) {
      setFormErr("กรุณากรอกรหัสวิชา ชื่อวิชา และเลือกห้องและครู");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        code: form.code.trim(),
        name: form.name.trim(),
        classroomId: form.classroomId,
        teacherId: form.teacherId,
        credit: Number(form.credit) || 0,
      };
      if (editing) await updateSubject(editing.id, payload);
      else await createSubject(payload);
      setFormOpen(false);
      await refresh();
    } catch (e) {
      console.error(e);
      setFormErr("บันทึกไม่สำเร็จ");
    } finally {
      setSaving(false);
    }
  }

  async function confirmDelete() {
    if (!toDelete) return;
    setDeleting(true);
    try {
      await deleteSubject(toDelete.id);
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
        title="จัดการรายวิชา"
        subtitle="แต่ละวิชากำหนดห้องเรียนและครูผู้สอน (1 section = วิชา + ห้อง + ครู)"
        action={
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" /> เพิ่มรายวิชา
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
                <Th>รหัส</Th>
                <Th>ชื่อวิชา</Th>
                <Th>ห้องเรียน</Th>
                <Th>ครูผู้สอน</Th>
                <Th>หน่วยกิต</Th>
                <Th className="text-right">จัดการ</Th>
              </Tr>
            </THead>
            <TBody>
              {subjects.length === 0 ? (
                <EmptyRow colSpan={6} />
              ) : (
                subjects.map((s) => (
                  <Tr key={s.id}>
                    <Td className="font-mono text-xs">{s.code}</Td>
                    <Td className="font-medium text-slate-900">{s.name}</Td>
                    <Td>{lookup.classroom(s.classroomId)}</Td>
                    <Td>{lookup.teacher(s.teacherId)}</Td>
                    <Td>{s.credit ?? 0}</Td>
                    <Td className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => openEdit(s)}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setToDelete(s)}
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
        title={editing ? "แก้ไขรายวิชา" : "เพิ่มรายวิชา"}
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
          <div className="grid grid-cols-3 gap-3">
            <Input
              label="รหัสวิชา"
              placeholder="ว32101"
              value={form.code}
              onChange={(e) => setForm({ ...form, code: e.target.value })}
            />
            <Input
              className="col-span-2"
              label="ชื่อวิชา"
              placeholder="คณิตศาสตร์"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>
          <Select
            label="ห้องเรียน"
            placeholder="— เลือกห้อง —"
            value={form.classroomId}
            onChange={(e) => setForm({ ...form, classroomId: e.target.value })}
          >
            {classrooms.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Select>
          <Select
            label="ครูผู้สอน"
            placeholder="— เลือกครู —"
            value={form.teacherId}
            onChange={(e) => setForm({ ...form, teacherId: e.target.value })}
          >
            {teachers.map((t) => (
              <option key={t.uid} value={t.uid}>
                {t.firstName} {t.lastName}
              </option>
            ))}
          </Select>
          <Input
            label="หน่วยกิต"
            type="number"
            value={form.credit}
            onChange={(e) => setForm({ ...form, credit: e.target.value })}
          />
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
        title="ลบรายวิชา"
        danger
        loading={deleting}
        confirmText="ลบ"
        message={`ต้องการลบวิชา "${toDelete?.name}" ใช่ไหม?`}
      />
    </div>
  );
}
