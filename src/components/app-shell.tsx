"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { logout } from "@/lib/auth-actions";

const nav = [
  { href: "/", label: "Dashboard", short: "D", level: 1 },
  { href: "/personnel", label: "Personel", short: "P", level: 1 },
  { href: "/tasks", label: "Zadania", short: "Z", level: 1 },
  { href: "/documents", label: "Dokumenty", short: "D", level: 1 },
  { href: "/communications", label: "Komunikaty", short: "K", level: 1 },
  { href: "/activity", label: "Dziennik", short: "A", level: 8 },
];

export function AppShell({ user, children }: { user: { name?: string | null; accessLevel: number }; children: ReactNode }) {
  const pathname = usePathname();
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <Link className="brand" href="/" aria-label="SFA Dashboard">
          <span className="brand-mark">SFA</span>
          <span><strong>S.F.A.</strong><small>Management System</small></span>
        </Link>
        <nav className="nav-list" aria-label="Główna nawigacja">
          {nav.filter((item) => item.level <= user.accessLevel).map((item) => (
            <Link key={item.href} href={item.href} className={pathname === item.href || pathname.startsWith(`${item.href}/`) ? "active" : ""}>
              <span className="nav-short">{item.short}</span>
              <span>{item.label}</span>
            </Link>
          ))}
        </nav>
        <div className="side-user">
          <span className="avatar">{user.name?.slice(0, 2).toUpperCase()}</span>
          <span><strong>{user.name}</strong><small>Poziom {user.accessLevel}</small></span>
        </div>
      </aside>
      <main className="main-content">
        <header className="topbar">
          <div>
            <span className="status-dot" /> <span>SYSTEM OPERACYJNY</span>
          </div>
          <form action={logout}>
            <button className="logout" type="submit">Wyloguj</button>
          </form>
        </header>
        {children}
      </main>
    </div>
  );
}
