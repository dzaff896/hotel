import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { ROLE_LABELS, isRoleCode } from "@/lib/roles";
import { logout } from "@/app/hotel/actions";
import RoleNavigation from "./RoleNavigation";

export const dynamic = "force-dynamic";

export default async function HotelLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const session = await auth();
  const role = session?.user?.role;
  if (!session?.user || !isRoleCode(role)) redirect("/login");

  return (
    <main className="hotel-shell">
      <header className="hotel-toolbar">
        <strong>Huss Huss Huss Hotel</strong>
        <div className="hotel-account">
          <span>
            {session.user.name || session.user.email} · {ROLE_LABELS[role]}
          </span>
          <form action={logout}>
            <button type="submit">Keluar</button>
          </form>
        </div>
      </header>
      <RoleNavigation role={role} />
      {children}
    </main>
  );
}
