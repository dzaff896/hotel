import { requireRole } from "@/app/hotel/access";

export const dynamic = "force-dynamic";

export default async function FrontdeskPage() {
  await requireRole(["ADMIN", "MANAGER", "RESEPSIONIS"]);
  return (
    <main className="role-page">
      <section className="role-page-heading">
        <div>
          <p>Operasional Front Desk</p>
          <h1>Front desk hotel</h1>
        </div>
      </section>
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
