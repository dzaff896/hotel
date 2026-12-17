"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import type { RoleCode } from "@/lib/roles";

type NavigationItem = {
  label: string;
  href: string;
  views: readonly string[];
};

const navigationByRole: Record<RoleCode, readonly NavigationItem[]> = {
  ADMIN: [
    { label: "Beranda", href: "/hotel", views: [] },
    { label: "Kelola Akun", href: "/hotel?view=accounts", views: ["accounts"] },
    { label: "Pengaturan", href: "/hotel?view=settings", views: ["settings", "set"] },
    { label: "Laporan", href: "/hotel?view=reports", views: ["reports"] },
    { label: "Front Desk", href: "/hotel?view=frontdesk", views: ["frontdesk", "kamar"] },
    { label: "Tamu Menginap", href: "/hotel?view=stay", views: ["stay"] },
    { label: "Kasir", href: "/hotel?view=cepat", views: ["cepat"] },
    { label: "Riwayat", href: "/hotel?view=riwayat", views: ["riwayat"] },
  ],
  MANAGER: [
    { label: "Beranda", href: "/hotel", views: [] },
    { label: "Laporan", href: "/hotel?view=reports", views: ["reports"] },
    { label: "Front Desk", href: "/hotel?view=frontdesk", views: ["frontdesk", "kamar"] },
    { label: "Tamu Menginap", href: "/hotel?view=stay", views: ["stay"] },
    { label: "Kasir", href: "/hotel?view=cepat", views: ["cepat"] },
    { label: "Riwayat", href: "/hotel?view=riwayat", views: ["riwayat"] },
  ],
  RESEPSIONIS: [
    { label: "Beranda", href: "/hotel", views: [] },
    { label: "Front Desk", href: "/hotel?view=frontdesk", views: ["frontdesk", "kamar"] },
    { label: "Tamu Menginap", href: "/hotel?view=stay", views: ["stay"] },
    { label: "Kasir", href: "/hotel?view=cepat", views: ["cepat"] },
  ],
};

export default function RoleNavigation({ role }: { role: RoleCode }) {
  const searchParams = useSearchParams();
  const view = searchParams.get("view");
  const items = navigationByRole[role];

  return (
    <nav aria-label="Menu role" className="role-nav">
      {items.map((item) => {
        const selected = view
          ? item.views.includes(view)
          : item.label === "Beranda";

        return (
          <Link
            aria-current={selected ? "page" : undefined}
            className={selected ? "active" : undefined}
            href={item.href}
            key={item.label}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
