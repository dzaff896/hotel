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
            key={view}
            src={`/hotel/dashboard?tab=${view}`}
            title="Dashboard operasional hotel"
          />
        </main>
      );
    }
  }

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
    </main>
  );
}
