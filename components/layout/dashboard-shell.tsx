
"use client";

import { useState } from "react";
import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Hotel,
  LayoutDashboard,
  CalendarDays,
  ChartColumnIncreasing,
  UsersRound,
  Database,
  Menu,
  X,
  ChevronRight,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

type NavItem = {
  label: string;
  href: string;
  icon: LucideIcon;
};

const navItems: NavItem[] = [
  {
    label: "Ringkasan",
    href: "/overview",
    icon: LayoutDashboard,
  },
  {
    label: "Analisis Pemesanan",
    href: "/booking-analytics",
    icon: CalendarDays,
  },
  {
    label: "Analisis Harga",
    href: "/revenue-pricing",
    icon: ChartColumnIncreasing,
  },
  {
    label: "Analisis Tamu",
    href: "/guest-analytics",
    icon: UsersRound,
  },
];

const pageInfo: Record<
  string,
  { title: string; description: string }
> = {
  "/overview": {
    title: "Ringkasan",
    description:
      "Gambaran menyeluruh pola dan karakteristik pemesanan hotel.",
  },
  "/booking-analytics": {
    title: "Analisis Pemesanan",
    description:
      "Pelajari tren, distribusi, dan pola pembatalan pemesanan.",
  },
  "/revenue-pricing": {
    title: "Analisis Harga",
    description:
      "Jelajahi pola tarif harian dan estimasi nilai pemesanan.",
  },
  "/guest-analytics": {
    title: "Analisis Tamu",
    description:
      "Pahami asal, komposisi, dan karakteristik tamu hotel.",
  },
};

export default function DashboardShell({
  children,
}: {
  children: ReactNode;
}) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const currentPage = pageInfo[pathname] ?? pageInfo["/overview"];

  return (
    <div className={`app-shell ${mobileOpen ? "mobile-nav-open" : ""}`}>
      {/* SIDEBAR */}
      <aside className="sidebar">
        {/* BRAND */}
        <div className="brand">
          <div className="brand-logo">
            <Hotel size={22} strokeWidth={1.8} />
          </div>

          <div className="brand-text">
            <strong>Hotel Intelligence</strong>
            <span>ANALITIK PERHOTELAN</span>
          </div>

          <button
            type="button"
            className="mobile-close"
            onClick={() => setMobileOpen(false)}
            aria-label="Tutup navigasi"
          >
            <X size={19} />
          </button>
        </div>

        <div className="sidebar-divider" />

        {/* NAVIGATION LABEL */}
        <div className="nav-section-label">
          RUANG ANALISIS
        </div>

        {/* NAVIGATION MENU */}
        <nav className="sidebar-nav">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`nav-link ${active ? "active" : ""}`}
                aria-current={active ? "page" : undefined}
              >
                <Icon size={19} strokeWidth={1.8} />

                <span>{item.label}</span>

                {active && (
                  <ChevronRight
                    className="nav-arrow"
                    size={16}
                  />
                )}
              </Link>
            );
          })}
        </nav>

        <div className="sidebar-spacer" />


        {/* SIDEBAR FOOTER */}
        <div className="sidebar-footer">
          <span>HOTEL INTELLIGENCE DASHBOARD</span>
          <span>ANALISIS DATA PEMESANAN HOTEL</span>
        </div>
      </aside>

      {/* MOBILE BACKDROP */}
      {mobileOpen && (
        <button
          type="button"
          className="sidebar-backdrop"
          aria-label="Tutup navigasi"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* MAIN CONTENT */}
      <div className="app-main">
        {/* TOPBAR */}
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="mobile-menu-button"
              onClick={() => setMobileOpen(true)}
              aria-label="Buka navigasi"
            >
              <Menu size={21} />
            </button>

            <div className="topbar-heading">
              <div className="breadcrumb">
                <span>HOTEL INTELLIGENCE</span>

                <span className="breadcrumb-separator">
                  /
                </span>

                <strong>
                  {currentPage.title.toUpperCase()}
                </strong>
              </div>

              <h1>{currentPage.title}</h1>

              <p>{currentPage.description}</p>
            </div>
          </div>

          {/* TOPBAR IDENTITY */}
          <div className="topbar-right">
            <div
              className="topbar-avatar"
              title="Hotel Intelligence"
            >
              HI
            </div>
          </div>
        </header>

        {/* PAGE CONTENT */}
        <main className="page-content">
          {children}
        </main>
      </div>
    </div>
  );
}
