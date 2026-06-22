import { ProtectedShell } from "@/components/ProtectedShell";

export default function StudentLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <ProtectedShell role="student">{children}</ProtectedShell>;
}
