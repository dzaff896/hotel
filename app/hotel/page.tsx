import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { ROLE_LABELS, ROLE_TASKS, isRoleCode } from "@/lib/roles";
import AccountsPage from "@/app/hotel/accounts/page";
import SettingsPage from "@/app/hotel/settings/page";
import ReportsPage from "@/app/hotel/reports/page";
import FrontdeskPage from "@/app/hotel/frontdesk/page";

export const dynamic = "force-dynamic";

export default async function HotelPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string }>;
}) {
  const session = await auth();
  const role = session?.user?.role;
  if (!session?.user || !isRoleCode(role)) redirect("/login");
  const { view } = await searchParams;

  if (view === "accounts" && role === "ADMIN") return <AccountsPage />;
  if (view === "settings" && role === "ADMIN") return <SettingsPage />;
  if (view === "reports" && (role === "ADMIN" || role === "MANAGER")) return <ReportsPage />;
  if (view === "frontdesk") return <FrontdeskPage />;
  if (view && ["kamar", "stay", "cepat", "riwayat", "set"].includes(view)) {
    const allowed =
      role === "ADMIN"
        ? ["kamar", "stay", "cepat", "riwayat", "set"]
        : role === "MANAGER"
          ? ["kamar", "stay", "cepat", "riwayat"]
          : ["kamar", "stay", "cepat"];
    if (allowed.includes(view)) {
      return (
        <main className="role-page">
          <iframe
            className="role-embedded-frame"
            src={`/hotel/dashboard?tab=${view}`}
            title="Dashboard operasional hotel"
          />
        </main>
      );
    }
  }

  const cards =
    role === "ADMIN"
      ? [
          { href: "/hotel?view=accounts", icon: "◎", title: "Kelola Akun", text: "Tambah, ubah role, aktifkan, reset password, atau hapus akun staf." },
          { href: "/hotel?view=settings", icon: "⚙", title: "Pengaturan Hotel", text: "Kelola rekening bank, QRIS, dan konfigurasi operasional." },
          { href: "/hotel?view=reports", icon: "▥", title: "Laporan Lengkap", text: "Tinjau transaksi, pendapatan, dan riwayat pembayaran." },
          { href: "/hotel?view=frontdesk", icon: "▰", title: "Front Desk", text: "Kelola kamar, tamu, check-in, check-out, dan layanan." },
        ]
      : role === "MANAGER"
        ? [
            { href: "/hotel?view=reports", icon: "▥", title: "Laporan Operasional", text: "Lihat ringkasan kamar, transaksi, dan pendapatan." },
            { href: "/hotel?view=frontdesk", icon: "▰", title: "Pengawasan Front Desk", text: "Pantau tamu menginap dan operasional kamar." },
            { href: "/hotel?view=cepat", icon: "▤", title: "Monitoring Kasir", text: "Bantu pengawasan penjualan langsung dan kasir." },
          ]
        : [
            { href: "/hotel?view=frontdesk", icon: "▰", title: "Front Desk", text: "Kelola kamar tersedia, tamu menginap, dan check-out." },
            { href: "/hotel?view=stay", icon: "♟", title: "Tamu Menginap", text: "Cari tamu, tambah layanan, dan lakukan check-out." },
            { href: "/hotel?view=cepat", icon: "▤", title: "Kasir Cepat", text: "Catat penjualan makanan, laundry, minibar, dan layanan." },
          ];

  return (
    <main className="role-home">
      <section className="role-welcome">
        <div>
          <p>Dashboard {ROLE_LABELS[role]}</p>
          <h1>Selamat datang, {session.user.name || "Staf Hotel"}</h1>
        </div>
        <span>{ROLE_LABELS[role]}</span>
      </section>
      <section aria-label={`Tugas ${ROLE_LABELS[role]}`} className="role-duties-card">
        <h2>Tugas Anda</h2>
        <ul>
          {ROLE_TASKS[role].map((task) => (
            <li key={task}>{task}</li>
          ))}
        </ul>
      </section>
      <section className="role-card-grid">
        {cards.map((card) => (
          <a className="role-feature-card" href={card.href} key={card.title}>
            <span aria-hidden="true">{card.icon}</span>
            <div>
              <h2>{card.title}</h2>
              <p>{card.text}</p>
            </div>
            <b aria-hidden="true">→</b>
          </a>
        ))}
      </section>
    </main>
  );
}
