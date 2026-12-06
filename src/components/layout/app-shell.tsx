"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  BookOpen,
  FileText,
  Inbox,
  KeyRound,
  LogOut,
  Menu,
  Plus,
  Search,
  Settings,
  Tag,
  Sparkles,
  Ticket,
  UserRound,
  Users,
  X,
} from "lucide-react";
import { logoutAction } from "@/server/actions/auth";
import { cn } from "@/lib/cn";
import { ROLE_LABELS } from "@/lib/constants";
import { ThemeToggle } from "@/components/layout/theme-toggle";

type ShellUser = {
  id: string;
  username: string;
  name: string;
  role: string;
  cohortLabel?: string | null;
};

const navItems = [{ href: "/", label: "文档库", icon: BookOpen, exact: true }];

const adminItems = [
  { href: "/admin/review", label: "审核发布", icon: Inbox },
  { href: "/admin/documents", label: "文档管理", icon: FileText },
  { href: "/admin/taxonomy", label: "分类体系", icon: Tag },
  { href: "/admin/templates", label: "模板", icon: Sparkles },
  { href: "/admin/secrets", label: "Secrets", icon: KeyRound },
  { href: "/admin/members", label: "成员管理", icon: Users },
  { href: "/admin/invites", label: "邀请码", icon: Ticket },
  { href: "/admin/settings", label: "站点设置", icon: Settings },
];

function isActive(pathname: string, href: string, exact?: boolean) {
  if (exact) return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}

function Avatar({ name, className }: { name: string; className?: string }) {
  return (
    <span
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full bg-primary-container font-semibold text-on-primary-container",
        className
      )}
    >
      {name.slice(0, 1).toUpperCase()}
    </span>
  );
}

function Brand() {
  return (
    <Link href="/" className="flex items-center gap-3 rounded-xl px-1 py-1">
      <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-primary text-lg font-black tracking-tight text-on-primary shadow-e1">
        7
      </span>
      <span className="truncate text-[15px] font-semibold text-on-surface">创客七户社</span>
    </Link>
  );
}

function NavLink({
  href,
  label,
  icon: Icon,
  active,
  badge,
  onNavigate,
}: {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  active: boolean;
  badge?: number;
  onNavigate?: () => void;
}) {
  return (
    <Link
      href={href}
      onClick={onNavigate}
      className={cn(
        "group flex h-10 items-center gap-3 rounded-full px-4 text-sm font-medium transition-[background-color,color,transform] duration-200 ease-[var(--md-ease-standard)] active:scale-[0.99]",
        active
          ? "bg-secondary-container text-on-secondary-container"
          : "text-on-surface-variant hover:bg-on-surface/5 hover:text-on-surface"
      )}
    >
      <Icon className="h-[18px] w-[18px] shrink-0 transition-transform duration-200 group-hover:scale-105" />
      <span className="truncate">{label}</span>
      {badge ? (
        <span className="ml-auto flex h-5 min-w-5 items-center justify-center rounded-full bg-error px-1.5 text-[11px] font-semibold text-on-error">
          {badge > 99 ? "99+" : badge}
        </span>
      ) : null}
    </Link>
  );
}

function SidebarContent({
  user,
  pendingCount,
  pathname,
  onNavigate,
}: {
  user: ShellUser;
  pendingCount: number;
  pathname: string;
  onNavigate?: () => void;
}) {
  return (
    <div className="flex h-full flex-col gap-5 overflow-y-auto px-3 py-4">
      <div className="flex items-center justify-between">
        <Brand />
      </div>

      <nav className="space-y-1">
        {navItems.map((item) => (
          <NavLink
            key={item.href}
            href={item.href}
            label={item.label}
            icon={item.icon}
            active={isActive(pathname, item.href, item.exact)}
            onNavigate={onNavigate}
          />
        ))}
      </nav>

      {user.role === "ADMIN" ? (
        <div>
          <p className="px-4 pb-1.5 text-[11px] font-semibold tracking-wider text-on-surface-variant/70">
            管理后台
          </p>
          <div className="space-y-0.5">
            {adminItems.map((item) => (
              <NavLink
                key={item.href}
                href={item.href}
                label={item.label}
                icon={item.icon}
                active={isActive(pathname, item.href)}
                badge={item.href === "/admin/review" ? pendingCount : undefined}
                onNavigate={onNavigate}
              />
            ))}
          </div>
        </div>
      ) : null}

      <div className="mt-auto pt-2">
        <Link
          href="/me"
          onClick={onNavigate}
          className="flex items-center gap-3 rounded-2xl border border-outline-variant/60 bg-surface-container-lowest p-2.5 transition hover:bg-surface-container"
        >
          <Avatar name={user.name} className="h-9 w-9 text-sm" />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[13px] font-medium text-on-surface">{user.name}</span>
            <span className="block truncate text-[11px] text-on-surface-variant">
              {ROLE_LABELS[user.role] ?? user.role}
              {user.cohortLabel ? ` · ${user.cohortLabel}` : ""}
            </span>
          </span>
          <UserRound className="h-4 w-4 text-on-surface-variant" />
        </Link>
      </div>
    </div>
  );
}

export function AppShell({
  user,
  pendingCount,
  children,
}: {
  user: ShellUser;
  pendingCount: number;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    setDrawerOpen(false);
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    document.body.style.overflow = drawerOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [drawerOpen]);

  const hideFab = pathname === "/docs/new" || /^\/docs\/[^/]+\/edit$/.test(pathname);

  return (
    <div className="min-h-dvh bg-surface">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-72 border-r border-outline-variant/60 bg-surface-container-low md:block">
        <SidebarContent user={user} pendingCount={pendingCount} pathname={pathname} />
      </aside>

      {drawerOpen ? (
        <div className="fixed inset-0 z-50 md:hidden">
          <button
            aria-label="关闭导航"
            className="absolute inset-0 animate-fade-in bg-scrim/40 backdrop-blur-sm"
            onClick={() => setDrawerOpen(false)}
          />
          <div className="absolute inset-y-0 left-0 w-[85%] max-w-xs animate-slide-in border-r border-outline-variant/60 bg-surface-container-low shadow-e4">
            <button
              aria-label="关闭导航"
              onClick={() => setDrawerOpen(false)}
              className="absolute right-3 top-4 z-10 flex h-9 w-9 items-center justify-center rounded-full text-on-surface-variant hover:bg-on-surface/10"
            >
              <X className="h-4 w-4" />
            </button>
            <SidebarContent
              user={user}
              pendingCount={pendingCount}
              pathname={pathname}
              onNavigate={() => setDrawerOpen(false)}
            />
          </div>
        </div>
      ) : null}

      <div className="md:pl-72">
        <header className="sticky top-0 z-20 border-b border-outline-variant/60 bg-surface/85 backdrop-blur-md">
          <div className="mx-auto flex h-16 w-full max-w-6xl items-center gap-3 px-4 md:px-8">
            <button
              aria-label="打开导航"
              onClick={() => setDrawerOpen(true)}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-on-surface-variant hover:bg-on-surface/5 md:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>

            <form action="/" className="relative min-w-0 flex-1 sm:max-w-md">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-on-surface-variant" />
              <input
                type="search"
                name="q"
                placeholder="搜索文档"
                className="h-10 w-full rounded-full border border-transparent bg-surface-container-high pl-10 pr-4 text-sm text-on-surface placeholder:text-on-surface-variant/70 focus:border-primary focus:bg-surface-container-lowest focus:outline-none focus:ring-2 focus:ring-primary/15"
              />
            </form>

            <div className="ml-auto flex shrink-0 items-center gap-1">
              <ThemeToggle />

              <div className="relative">
                <button
                  onClick={() => setMenuOpen((open) => !open)}
                  aria-label="账号菜单"
                  aria-expanded={menuOpen}
                  className="flex items-center gap-2 rounded-full p-1 pr-2 hover:bg-on-surface/5"
                >
                  <Avatar name={user.name} className="h-8 w-8 text-[13px]" />
                  <span className="hidden max-w-24 truncate text-sm font-medium text-on-surface lg:block">
                    {user.name}
                  </span>
                </button>

                {menuOpen ? (
                  <>
                    <button
                      aria-label="关闭账号菜单"
                      className="fixed inset-0 z-10 cursor-default"
                      onClick={() => setMenuOpen(false)}
                    />
                    <div className="absolute right-0 top-12 z-20 w-56 animate-menu-in overflow-hidden rounded-2xl border border-outline-variant/70 bg-surface-container-low shadow-e3">
                      <div className="border-b border-outline-variant/60 px-4 py-3">
                        <p className="truncate text-sm font-semibold text-on-surface">{user.name}</p>
                        <p className="truncate text-xs text-on-surface-variant">@{user.username}</p>
                        <p className="mt-1 text-[11px] text-primary">
                          {ROLE_LABELS[user.role]}
                          {user.cohortLabel ? ` · ${user.cohortLabel}` : ""}
                        </p>
                      </div>
                      <div className="p-1.5">
                        <Link
                          href="/me"
                          onClick={() => setMenuOpen(false)}
                          className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-on-surface hover:bg-on-surface/5"
                        >
                          <UserRound className="h-4 w-4" />
                          个人中心
                        </Link>
                        {user.role === "ADMIN" ? (
                          <Link
                            href="/admin/review"
                            onClick={() => setMenuOpen(false)}
                            className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-on-surface hover:bg-on-surface/5"
                          >
                            <Settings className="h-4 w-4" />
                            管理后台
                          </Link>
                        ) : null}
                        <form action={logoutAction}>
                          <button
                            type="submit"
                            className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-error hover:bg-error/10"
                          >
                            <LogOut className="h-4 w-4" />
                            退出登录
                          </button>
                        </form>
                      </div>
                    </div>
                  </>
                ) : null}
              </div>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl px-4 pb-24 pt-6 md:px-8 md:pt-8">
          <div key={pathname} className="page-enter">
            {children}
          </div>
        </main>
      </div>

      {!hideFab ? (
        <Link
          href="/docs/new"
          className="md-btn animate-fab-in group fixed bottom-6 right-5 z-20 flex h-14 items-center gap-2 rounded-2xl bg-primary-container px-5 text-sm font-semibold text-on-primary-container shadow-e3 transition-[box-shadow,background-color,transform] duration-200 ease-[var(--md-ease-standard)] hover:shadow-e4 hover:brightness-[1.03] active:scale-[0.98] md:bottom-8 md:right-8"
        >
          <Plus className="h-5 w-5 transition-transform duration-300 ease-[var(--md-ease-emphasized)] group-hover:rotate-90" />
          <span className="hidden sm:inline">新建文档</span>
        </Link>
      ) : null}
    </div>
  );
}
