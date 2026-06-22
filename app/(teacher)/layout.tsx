import { ProtectedShell } from "@/components/ProtectedShell";

export default function TeacherLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <ProtectedShell role="teacher">{children}</ProtectedShell>;
}
