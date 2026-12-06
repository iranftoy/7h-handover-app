import type { Metadata } from "next";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { AppShell } from "@/components/layout/app-shell";

export const metadata: Metadata = {
  title: { default: "文档库", template: "%s · 创客七户社" },
};

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();

  let pendingCount = 0;
  if (user.role === "ADMIN") {
    const [documents, edits] = await Promise.all([
      prisma.document.count({ where: { status: "PENDING" } }),
      prisma.pendingEdit.count({ where: { rejected: false } }),
    ]);
    pendingCount = documents + edits;
  }

  return (
    <AppShell
      user={{
        id: user.id,
        username: user.username,
        name: user.name,
        role: user.role,
        cohortLabel: user.cohort?.label ?? null,
      }}
      pendingCount={pendingCount}
    >
      {children}
    </AppShell>
  );
}
