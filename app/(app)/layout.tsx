import { AppShell } from "@/components/shell/app-shell";

export default function LayoutDoApp({
  children,
}: {
  children: React.ReactNode;
}) {
  return <AppShell>{children}</AppShell>;
}
