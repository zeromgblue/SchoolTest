"use client";

import { useEffect, useMemo, useState } from "react";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { listClassrooms } from "@/lib/data/classrooms";
import { createUser, deleteUser, listUsers, updateUser } from "@/lib/data/users";
import type { Classroom, Role, UserProfile } from "@/lib/types";
import { ROLE_LABEL } from "@/lib/types";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, PageHeader } from "@/components/ui/Card";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Input } from "@/components/ui/Input";
import { Loader } from "@/components/ui/Loader";
import { Modal } from "@/components/ui/Modal";
import { Select } from "@/components/ui/Select";
import { Table, TBody, Td, Th, THead, Tr, EmptyRow } from "@/components/ui/Table";

interface FormState {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  role: Role;
  classroomId: string;
  studentNumber: string;
  phone: string;
}

const EMPTY: FormState = {
  email: "",
  password: "",
  firstName: "",
  lastName: "",
  role: "student",
  classroomId: "",
  studentNumber: "",
  phone: "",
};

function authMessage(err: unknown): string {
  const code = (err as { code?: string })?.code ?? "";
  if (code === "auth/email-already-in-use") return "อีเมลนี้ถูกใช้แล้ว";
  if (code === "auth/invalid-email") return "รูปแบบอีเมลไม่ถูกต้อง";
  if (code === "auth/weak-password")
    return "รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร";
  if (code === "auth/permission-denied")
    return "ไม่มีสิทธิ์ (ตรวจสอบ Firestore rules)";
  return "เกิดข้อผิดพลาด กรุณาลองอีกครั้ง";
}

export default function AdminUsersPage() {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [classrooms, setClassrooms] = useState<Classroom[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<"all" | Role>("all");

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<UserProfile | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY);
  const [saving, setSaving] = useState(false);
  const [formErr, setFormErr] = useState<string | null>(null);

  const [toDelete, setToDelete] = useState<UserProfile | null>(null);
  const [deleting, setDeleting] = useState(false);

  const classroomName = useMemo(() => {
    const m = new Map(classrooms.map((c) => [c.id, c.name]));
    return (id?: string | null) => (id ? m.get(id) ?? "—" : "—");
  }, [classrooms]);

  async function refresh() {
    setLoading(true);
    setError(null);
    try {
      const [u, c] = await Promise.all([listUsers(), listClassrooms()]);
      setUsers(u);
      setClassrooms(c);
    } catch (e) {
      console.error(e);
      setError("โหลดข้อมูลไม่สำเร็จ ตรวจสอบการเชื่อมต่อ Firebase");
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

  function openEdit(u: UserProfile) {
    setEditing(u);
    setForm({
      email: u.email,
      password: "",
      firstName: u.firstName,
      lastName: u.lastName,
      role: u.role,
      classroomId: u.classroomId ?? "",
      studentNumber: u.studentNumber?.toString() ?? "",
      phone: u.phone ?? "",
    });
    setFormErr(null);
    setFormOpen(true);
  }

  async function submit() {
    setFormErr(null);
    setSaving(true);
    try {
      if (editing) {
        await updateUser(editing.uid, {
          firstName: form.firstName.trim(),
          lastName: form.lastName.trim(),
          role: form.role,
          classroomId: form.role === "student" ? form.classroomId || null : null,
          studentNumber:
            form.role === "student" && form.studentNumber
              ? Number(form.studentNumber)
              : null,
          phone: form.phone || null,
        });
      } else {
        if (!form.email || !form.password)
          throw new Error("กรุณากรอกอีเมลและรหัสผ่าน");
        await createUser({
          email: form.email,
          password: form.password,
          firstName: form.firstName,
          lastName: form.lastName,
          role: form.role,
          classroomId: form.role === "student" ? form.classroomId || null : null,
          studentNumber:
            form.role === "student" && form.studentNumber
              ? Number(form.studentNumber)
              : null,
          phone: form.phone || null,
        });
      }
      setFormOpen(false);
      await refresh();
    } catch (e) {
      console.error(e);
      setFormErr(
        e instanceof Error && e.message.startsWith("กรุณา")
          ? e.message
          : authMessage(e),
      );
    } finally {
      setSaving(false);
    }
  }

  async function confirmDelete() {
    if (!toDelete) return;
    setDeleting(true);
    try {
      await deleteUser(toDelete.uid);
      setToDelete(null);
      await refresh();
    } catch (e) {
      console.error(e);
      setFormErr(authMessage(e));
    } finally {
      setDeleting(false);
    }
  }

  const filtered = users.filter((u) => {
    if (roleFilter !== "all" && u.role !== roleFilter) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      `${u.firstName} ${u.lastName}`.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q)
    );
  });

  return (
    <div>
      <PageHeader
        title="จัดการผู้ใช้"
        subtitle="เพิ่ม / แก้ไข / ลบ บัญชีนักเรียน ครู และผู้ดูแล"
        action={
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" /> เพิ่มผู้ใช้
          </Button>
        }
      />

      <Card className="mb-4 p-4">
        <div className="flex flex-wrap items-center gap-3">
          <Input
            className="max-w-xs"
            placeholder="ค้นหาชื่อหรืออีเมล..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <Select
            className="max-w-[10rem]"
            value={roleFilter}
            onChange={(e) =>
              setRoleFilter(e.target.value as "all" | Role)
            }
          >
            <option value="all">ทุกบทบาท</option>
            <option value="student">นักเรียน</option>
            <option value="teacher">ครู</option>
            <option value="admin">ผู้ดูแล</option>
          </Select>
        </div>
      </Card>

      <Card>
        {loading ? (
          <Loader />
        ) : error ? (
          <p className="p-6 text-sm text-red-600">{error}</p>
        ) : (
          <Table>
            <THead>
              <Tr>
                <Th>ชื่อ-สกุล</Th>
                <Th>อีเมล</Th>
                <Th>บทบาท</Th>
                <Th>ห้องเรียน</Th>
                <Th className="text-right">จัดการ</Th>
              </Tr>
            </THead>
            <TBody>
              {filtered.length === 0 ? (
                <EmptyRow colSpan={5} />
              ) : (
                filtered.map((u) => (
                  <Tr key={u.uid}>
                    <Td className="font-medium text-slate-900">
                      {u.firstName} {u.lastName}
                      {u.role === "student" && u.studentNumber
                        ? ` (${u.studentNumber})`
                        : ""}
                    </Td>
                    <Td>{u.email}</Td>
                    <Td>
                      <Badge
                        tone={
                          u.role === "admin"
                            ? "violet"
                            : u.role === "teacher"
                              ? "blue"
                              : "gray"
                        }
                      >
                        {ROLE_LABEL[u.role]}
                      </Badge>
                    </Td>
                    <Td>
                      {u.role === "student" ? classroomName(u.classroomId) : "—"}
                    </Td>
                    <Td className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => openEdit(u)}
                          aria-label="แก้ไข"
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setToDelete(u)}
                          aria-label="ลบ"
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
        title={editing ? "แก้ไขผู้ใช้" : "เพิ่มผู้ใช้ใหม่"}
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
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="ชื่อ"
              value={form.firstName}
              onChange={(e) => setForm({ ...form, firstName: e.target.value })}
            />
            <Input
              label="นามสกุล"
              value={form.lastName}
              onChange={(e) => setForm({ ...form, lastName: e.target.value })}
            />
          </div>
          <Input
            label="อีเมล"
            type="email"
            disabled={!!editing}
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            hint={editing ? "ไม่สามารถแก้ไขอีเมลได้" : undefined}
          />
          {!editing && (
            <Input
              label="รหัสผ่าน"
              type="password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              hint="อย่างน้อย 6 ตัวอักษร"
            />
          )}
          <Select
            label="บทบาท"
            value={form.role}
            onChange={(e) =>
              setForm({ ...form, role: e.target.value as Role })
            }
          >
            <option value="student">นักเรียน</option>
            <option value="teacher">ครู</option>
            <option value="admin">ผู้ดูแล</option>
          </Select>
          {form.role === "student" && (
            <>
              <Select
                label="ห้องเรียน"
                placeholder="— เลือกห้อง —"
                value={form.classroomId}
                onChange={(e) =>
                  setForm({ ...form, classroomId: e.target.value })
                }
              >
                {classrooms.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>
              <div className="grid grid-cols-2 gap-3">
                <Input
                  label="เลขที่"
                  type="number"
                  value={form.studentNumber}
                  onChange={(e) =>
                    setForm({ ...form, studentNumber: e.target.value })
                  }
                />
                <Input
                  label="เบอร์โทร"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                />
              </div>
            </>
          )}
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
        title="ลบผู้ใช้"
        danger
        loading={deleting}
        confirmText="ลบ"
        message={`ต้องการลบ "${toDelete?.firstName} ${toDelete?.lastName}" ใช่ไหม? ข้อมูลจะถูกลบออกจากระบบ (บัญชีล็อกอินจะใช้งานไม่ได้)`}
      />
    </div>
  );
}
