"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { School } from "lucide-react";
import { useAuth } from "@/lib/auth/AuthContext";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";

function friendlyMessage(err: unknown): string {
  const code = (err as { code?: string })?.code ?? "";
  switch (code) {
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
      return "อีเมลหรือรหัสผ่านไม่ถูกต้อง";
    case "auth/too-many-requests":
      return "พยายามเข้าสู่ระบบบ่อยเกินไป กรุณารอสักครู่แล้วลองอีกครั้ง";
    case "auth/network-request-failed":
      return "ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้ ตรวจสอบการเชื่อมต่ออินเทอร์เน็ต";
    default:
      if (err instanceof Error && err.message === "NO_PROFILE") {
        return "บัญชียังไม่มีข้อมูลผู้ใช้ในระบบ กรุณาติดต่อผู้ดูแล";
      }
      return "เข้าสู่ระบบไม่สำเร็จ กรุณาลองอีกครั้ง";
  }
}

export default function LoginPage() {
  const { signIn } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const profile = await signIn(email, password);
      router.replace(`/${profile.role}`);
    } catch (err) {
      setError(friendlyMessage(err));
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10">
      <div className="w-full max-w-sm animate-fade-in">
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-violet-600 text-white shadow-sm">
            <School className="h-6 w-6" />
          </div>
          <h1 className="font-display text-xl font-bold text-slate-900">
            ระบบจัดการโรงเรียน
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            เข้าสู่ระบบเพื่อใช้งาน
          </p>
        </div>

        <div className="rounded-xl bg-white p-6 shadow-sm sm:p-8">
          <form onSubmit={onSubmit} className="space-y-4">
            <Input
              label="อีเมล"
              name="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="teacher@school.demo"
            />
            <Input
              label="รหัสผ่าน"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
            />
            {error && (
              <div className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-600">
                {error}
              </div>
            )}
            <Button type="submit" className="w-full" loading={busy}>
              เข้าสู่ระบบ
            </Button>
          </form>
        </div>

        <div className="mt-4 rounded-lg border border-dashed border-slate-200 bg-white/60 p-3 text-center text-xs text-slate-500">
          บัญชีทดลอง ·{" "}
          <span className="font-medium text-slate-700">
            admin / teacher / student @school.demo
          </span>{" "}
          · รหัส <span className="font-medium text-slate-700">password123</span>
        </div>
      </div>
    </div>
  );
}
