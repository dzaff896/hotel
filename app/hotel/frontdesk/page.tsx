import { requireRole } from "@/app/hotel/access";

export const dynamic = "force-dynamic";

export default async function FrontdeskPage() {
  await requireRole(["ADMIN", "MANAGER", "RESEPSIONIS"]);
  return (
    <main className="role-page role-page-embedded">
      <section className="embedded-section">
        <iframe
          className="role-embedded-frame"
          src="/hotel/dashboard?tab=kamar"
          title="Operasional kamar dan tamu"
        />
      </section>
    </main>
  );
}
